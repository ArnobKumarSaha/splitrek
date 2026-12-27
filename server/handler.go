package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"
)

const (
	maxUploadEvents    = 200
	maxCreateRoomBytes = 4 << 10
	minBlobBytes       = 12 + 16
)

var (
	hexPattern     = regexp.MustCompile(`^[0-9a-f]{64}$`)
	eventIDPattern = regexp.MustCompile(`^[\w-]{1,100}$`)
)

type httpError struct {
	status  int
	message string
}

func (e *httpError) Error() string { return e.message }

type api struct {
	cfg     config
	store   *store
	limiter *limiter
	log     *slog.Logger
}

func newHandler(cfg config, st *store, log *slog.Logger) (http.Handler, error) {
	join, err := newJoinHandler()
	if err != nil {
		return nil, err
	}
	a := &api{cfg: cfg, store: st, limiter: newLimiter(cfg.requestsPerMinute), log: log}

	limited := http.NewServeMux()
	limited.Handle("GET /join", join)
	limited.Handle("POST /v1/rooms", a.handle(a.createRoom))
	limited.Handle("POST /v1/rooms/{room}/events", a.handle(a.uploadEvents))
	limited.Handle("GET /v1/rooms/{room}/events", a.handle(a.downloadEvents))
	limited.Handle("/v1/rooms", methodNotAllowed("POST"))
	limited.Handle("/v1/rooms/{room}/events", methodNotAllowed("GET, HEAD, POST"))
	limited.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		writeError(w, http.StatusNotFound, "not found")
	})

	root := http.NewServeMux()
	root.HandleFunc("GET /healthz", a.health)
	root.Handle("/", a.limit(limited))
	return allowAnyOrigin(root), nil
}

func allowAnyOrigin(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("Access-Control-Allow-Origin", "*")
		h.Set("Access-Control-Expose-Headers", "Retry-After")
		h.Set("X-Content-Type-Options", "nosniff")
		if r.Method == http.MethodOptions {
			h.Set("Access-Control-Allow-Methods", "GET, POST")
			h.Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			h.Set("Access-Control-Max-Age", "7200")
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (a *api) limit(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ok, retryAfter := a.limiter.allow(clientPrefix(r, a.cfg.proxyHops), time.Now())
		if !ok {
			w.Header().Set("Retry-After", strconv.Itoa(retryAfter))
			writeError(w, http.StatusTooManyRequests, "too many requests")
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (a *api) handle(fn func(http.ResponseWriter, *http.Request) error) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		err := fn(w, r)
		var known *httpError
		switch {
		case err == nil:
		case errors.As(err, &known):
			writeError(w, known.status, known.message)
		case errors.Is(err, errWrongToken):
			writeError(w, http.StatusUnauthorized, err.Error())
		case errors.Is(err, errNoRoom):
			writeError(w, http.StatusNotFound, err.Error())
		case errors.Is(err, errDiverged):
			writeError(w, http.StatusConflict, err.Error())
		case errors.Is(err, errRoomFull):
			writeError(w, http.StatusInsufficientStorage, err.Error())
		case errors.Is(r.Context().Err(), context.Canceled):
		default:
			a.log.Error("request failed", "route", r.Pattern, "error", err)
			writeError(w, http.StatusInternalServerError, "internal error")
		}
	})
}

func (a *api) health(w http.ResponseWriter, r *http.Request) {
	if err := a.store.ping(r.Context()); err != nil {
		a.log.Error("health check failed", "error", err)
		writeError(w, http.StatusServiceUnavailable, "database unavailable")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (a *api) createRoom(w http.ResponseWriter, r *http.Request) error {
	token, err := bearerToken(r)
	if err != nil {
		return err
	}
	var body struct {
		Room string `json:"room"`
	}
	if err := readJSON(w, r, maxCreateRoomBytes, &body); err != nil {
		return err
	}
	if !hexPattern.MatchString(body.Room) {
		return badRequest("room must be 64 lowercase hex characters")
	}
	created, err := a.store.createRoom(r.Context(), body.Room, token)
	if err != nil {
		return err
	}
	status := http.StatusOK
	if created {
		status = http.StatusCreated
	}
	writeJSON(w, status, map[string]string{"room": body.Room})
	return nil
}

func (a *api) uploadEvents(w http.ResponseWriter, r *http.Request) error {
	roomKey, err := a.authorize(r)
	if err != nil {
		return err
	}
	var body struct {
		Events []event `json:"events"`
	}
	if err := readJSON(w, r, a.cfg.maxBodyBytes, &body); err != nil {
		return err
	}
	if body.Events == nil {
		return badRequest("events is missing")
	}
	if len(body.Events) > maxUploadEvents {
		return badRequest(fmt.Sprintf("at most %d events a call", maxUploadEvents))
	}
	for i, e := range body.Events {
		if !eventIDPattern.MatchString(e.ID) {
			return badRequest(fmt.Sprintf("events[%d]: invalid id", i))
		}
		if len(e.Blob) < minBlobBytes {
			return badRequest(fmt.Sprintf("events[%d]: blob is missing or too short", i))
		}
		if len(e.Blob) > a.cfg.maxBlobBytes {
			return &httpError{http.StatusRequestEntityTooLarge,
				fmt.Sprintf("events[%d]: blob is larger than %d bytes", i, a.cfg.maxBlobBytes)}
		}
	}

	seqs, err := a.store.appendEvents(r.Context(), roomKey, body.Events, a.cfg.maxRoomEvents)
	if err != nil {
		return err
	}
	type storedEvent struct {
		ID  string `json:"id"`
		Seq int64  `json:"seq"`
	}
	stored := make([]storedEvent, len(seqs))
	for i, seq := range seqs {
		stored[i] = storedEvent{ID: body.Events[i].ID, Seq: seq}
	}
	writeJSON(w, http.StatusOK, map[string]any{"events": stored})
	return nil
}

func (a *api) downloadEvents(w http.ResponseWriter, r *http.Request) error {
	roomKey, err := a.authorize(r)
	if err != nil {
		return err
	}
	query := r.URL.Query()
	var after int64
	if raw := query.Get("after"); raw != "" {
		after, err = strconv.ParseInt(raw, 10, 64)
		if err != nil || after < 0 {
			return badRequest("after must be a whole number, 0 or more")
		}
	}
	afterMark := query.Get("mark")
	if after > 0 && !hexPattern.MatchString(afterMark) {
		return badRequest("mark must be the one received with seq after")
	}
	page, mark, more, err := a.store.eventsAfter(r.Context(), roomKey, after, afterMark)
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusOK, map[string]any{"events": page, "mark": mark, "more": more})
	return nil
}

func (a *api) authorize(r *http.Request) (roomKey int64, err error) {
	room := r.PathValue("room")
	if !hexPattern.MatchString(room) {
		return 0, badRequest("room must be 64 lowercase hex characters")
	}
	token, err := bearerToken(r)
	if err != nil {
		return 0, err
	}
	return a.store.authenticate(r.Context(), room, token)
}

func bearerToken(r *http.Request) (string, error) {
	scheme, token, _ := strings.Cut(r.Header.Get("Authorization"), " ")
	if !strings.EqualFold(scheme, "Bearer") || !hexPattern.MatchString(token) {
		return "", &httpError{http.StatusUnauthorized, "missing or malformed token"}
	}
	return token, nil
}

func readJSON(w http.ResponseWriter, r *http.Request, limit int64, into any) error {
	data, err := io.ReadAll(http.MaxBytesReader(w, r.Body, limit))
	var tooLarge *http.MaxBytesError
	if errors.As(err, &tooLarge) {
		return &httpError{http.StatusRequestEntityTooLarge, fmt.Sprintf("body is larger than %d bytes", limit)}
	}
	if err != nil {
		return badRequest("body could not be read")
	}
	if err := json.Unmarshal(data, into); err != nil {
		return badRequest("body is not valid JSON of the expected shape")
	}
	return nil
}

func badRequest(message string) error {
	return &httpError{http.StatusBadRequest, message}
}

func methodNotAllowed(allow string) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Allow", allow)
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
	})
}

func writeError(w http.ResponseWriter, status int, message string) {
	if status == http.StatusUnauthorized {
		w.Header().Set("WWW-Authenticate", "Bearer")
	}
	writeJSON(w, status, map[string]string{"error": message})
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	// The status is already sent, so a failed write can only mean the client has gone.
	_ = json.NewEncoder(w).Encode(body)
}
