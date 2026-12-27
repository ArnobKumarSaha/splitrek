package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"net/netip"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"
)

var (
	testRoom  = strings.Repeat("a1", 32)
	testToken = strings.Repeat("b2", 32)
	testBlob  = bytes.Repeat([]byte{7}, 40)
)

type client struct {
	t       *testing.T
	handler http.Handler
	token   string
}

func testConfig() config {
	return config{maxBodyBytes: 1 << 20, maxBlobBytes: 1024, maxRoomEvents: 10000, requestsPerMinute: 100000}
}

func newClient(t *testing.T, cfg config, dbPath string) (*client, *store) {
	t.Helper()
	st, err := openStore(t.Context(), dbPath)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = st.close() })
	handler, err := newHandler(cfg, st, slog.New(slog.NewTextHandler(t.Output(), nil)))
	if err != nil {
		t.Fatal(err)
	}
	return &client{t: t, handler: handler, token: testToken}, st
}

func newRoomClient(t *testing.T, cfg config) *client {
	t.Helper()
	c, _ := newClient(t, cfg, filepath.Join(t.TempDir(), "test.db"))
	c.want(http.StatusCreated, "POST", "/v1/rooms", map[string]string{"room": testRoom})
	return c
}

func (c *client) do(method, path string, body any) *httptest.ResponseRecorder {
	c.t.Helper()
	var reader io.Reader
	if raw, ok := body.(string); ok {
		reader = strings.NewReader(raw)
	} else if body != nil {
		data, err := json.Marshal(body)
		if err != nil {
			c.t.Fatal(err)
		}
		reader = bytes.NewReader(data)
	}
	req := httptest.NewRequest(method, path, reader)
	if c.token != "" {
		req.Header.Set("Authorization", "Bearer "+c.token)
	}
	rec := httptest.NewRecorder()
	c.handler.ServeHTTP(rec, req)
	return rec
}

func (c *client) want(status int, method, path string, body any) *httptest.ResponseRecorder {
	c.t.Helper()
	rec := c.do(method, path, body)
	if rec.Code != status {
		c.t.Fatalf("%s %s = %d %s, want %d", method, path, rec.Code, rec.Body, status)
	}
	if status >= 400 {
		var e struct{ Error string }
		if err := json.Unmarshal(rec.Body.Bytes(), &e); err != nil || e.Error == "" {
			c.t.Fatalf("%s %s: error body %q", method, path, rec.Body)
		}
	}
	return rec
}

func (c *client) upload(ids ...string) []int64 {
	c.t.Helper()
	rec := c.want(http.StatusOK, "POST", eventsPath(testRoom), upload(testBlob, ids...))
	var got struct{ Events []event }
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		c.t.Fatal(err)
	}
	if len(got.Events) != len(ids) {
		c.t.Fatalf("got %d events back, sent %d", len(got.Events), len(ids))
	}
	seqs := make([]int64, len(ids))
	for i, e := range got.Events {
		if e.ID != ids[i] {
			c.t.Fatalf("result %d is for %q, want %q", i, e.ID, ids[i])
		}
		seqs[i] = e.Seq
	}
	return seqs
}

func (c *client) page(after int64, afterMark string) (events []event, mark string, more bool) {
	c.t.Helper()
	rec := c.want(http.StatusOK, "GET", fmt.Sprintf("%s?after=%d&mark=%s", eventsPath(testRoom), after, afterMark), nil)
	var got struct {
		Events []event
		Mark   string
		More   bool
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		c.t.Fatal(err)
	}
	return got.Events, got.Mark, got.More
}

func eventsPath(room string) string { return "/v1/rooms/" + room + "/events" }

func upload(blob []byte, ids ...string) map[string]any {
	events := []map[string]any{}
	for _, id := range ids {
		events = append(events, map[string]any{"id": id, "blob": blob})
	}
	return map[string]any{"events": events}
}

func numberedIDs(n int) []string {
	ids := make([]string, n)
	for i := range ids {
		ids[i] = fmt.Sprintf("event-%d", i)
	}
	return ids
}

func TestParallelUploadsNeverHideASeqFromAReader(t *testing.T) {
	c := newRoomClient(t, testConfig())
	const uploaders, calls, perCall = 8, 15, 3

	done := make(chan struct{})
	readerDone := make(chan struct{})
	go func() {
		defer close(readerDone)
		var cursor int64
		var mark string
		for stopping := false; !stopping; {
			select {
			case <-done:
				stopping = true
			default:
			}
			rec := c.do("GET", fmt.Sprintf("%s?after=%d&mark=%s", eventsPath(testRoom), cursor, mark), nil)
			var got struct {
				Events []event
				Mark   string
			}
			if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil || rec.Code != http.StatusOK {
				t.Errorf("read = %d, %v", rec.Code, err)
				return
			}
			for _, e := range got.Events {
				if e.Seq != cursor+1 {
					t.Errorf("reader saw seq %d right after %d", e.Seq, cursor)
					return
				}
				cursor = e.Seq
			}
			mark = got.Mark
		}
	}()

	var wg sync.WaitGroup
	for u := range uploaders {
		wg.Go(func() {
			for call := range calls {
				ids := make([]string, perCall)
				for i := range ids {
					ids[i] = fmt.Sprintf("u%d-c%d-%d", u, call, i)
				}
				rec := c.do("POST", eventsPath(testRoom), upload(testBlob, append(ids, "shared")...))
				if rec.Code != http.StatusOK {
					t.Errorf("upload = %d %s", rec.Code, rec.Body)
				}
			}
		})
	}
	wg.Wait()
	close(done)
	<-readerDone

	total := 0
	var after int64
	var mark string
	for more := true; more; {
		var events []event
		events, mark, more = c.page(after, mark)
		total += len(events)
		after = events[len(events)-1].Seq
	}
	if want := uploaders*calls*perCall + 1; total != want {
		t.Fatalf("stored %d events, want %d", total, want)
	}
}

func TestRepeatedUploadKeepsFirstSeqAndBlob(t *testing.T) {
	c := newRoomClient(t, testConfig())
	c.upload("a", "b")
	c.want(http.StatusOK, "POST", eventsPath(testRoom), upload(bytes.Repeat([]byte{9}, 40), "b"))
	if got := fmt.Sprint(c.upload("c", "b", "c", "a")); got != "[3 2 3 1]" {
		t.Fatalf("seqs = %s, want [3 2 3 1]", got)
	}
	events, _, more := c.page(0, "")
	if len(events) != 3 || more {
		t.Fatalf("got %d events, more %v", len(events), more)
	}
	if !bytes.Equal(events[1].Blob, testBlob) {
		t.Fatal("a repeated upload replaced the stored blob")
	}
}

func TestAccess(t *testing.T) {
	c := newRoomClient(t, testConfig())
	c.upload("a")
	c.want(http.StatusOK, "POST", "/v1/rooms", map[string]string{"room": testRoom})
	c.want(http.StatusNotFound, "GET", eventsPath(strings.Repeat("0", 64)), nil)

	for _, token := range []string{strings.Repeat("c3", 32), "", "short"} {
		c.token = token
		c.want(http.StatusUnauthorized, "GET", eventsPath(testRoom), nil)
		c.want(http.StatusUnauthorized, "POST", eventsPath(testRoom), upload(testBlob, "x"))
		c.want(http.StatusUnauthorized, "POST", "/v1/rooms", map[string]string{"room": testRoom})
	}
	c.token = testToken
	if events, _, _ := c.page(0, ""); len(events) != 1 {
		t.Fatalf("a refused upload was stored: %d events", len(events))
	}
}

func TestMalformedRequests(t *testing.T) {
	c := newRoomClient(t, testConfig())
	path := eventsPath(testRoom)
	c.want(http.StatusBadRequest, "POST", "/v1/rooms", map[string]string{"room": strings.Repeat("A1", 32)})
	c.want(http.StatusBadRequest, "GET", eventsPath("nope"), nil)
	c.want(http.StatusBadRequest, "GET", path+"?after=-1", nil)
	c.want(http.StatusBadRequest, "GET", path+"?after=x", nil)
	c.want(http.StatusBadRequest, "GET", path+"?after=1", nil)
	c.want(http.StatusBadRequest, "GET", path+"?after=1&mark=not-a-mark", nil)
	c.want(http.StatusBadRequest, "POST", path, `{"events":[`)
	c.want(http.StatusBadRequest, "POST", path, `{}`)
	c.want(http.StatusBadRequest, "POST", path, `{"events":[{"id":"a","blob":"not base64!"}]}`)
	c.want(http.StatusBadRequest, "POST", path, upload(testBlob[:minBlobBytes-1], "a"))
	c.want(http.StatusBadRequest, "POST", path, upload(testBlob, "has space"))
	c.want(http.StatusBadRequest, "POST", path, upload(testBlob, "newline\n"))
	c.want(http.StatusBadRequest, "POST", path, upload(testBlob, strings.Repeat("a", 101)))
	c.want(http.StatusBadRequest, "POST", path, upload(testBlob, numberedIDs(maxUploadEvents+1)...))
}

func TestSizeLimits(t *testing.T) {
	cfg := testConfig()
	cfg.maxBodyBytes, cfg.maxBlobBytes, cfg.maxRoomEvents = 4096, 1024, 3
	c := newRoomClient(t, cfg)

	c.want(http.StatusOK, "POST", eventsPath(testRoom), upload(make([]byte, 1024), "a"))
	c.want(http.StatusRequestEntityTooLarge, "POST", eventsPath(testRoom), upload(make([]byte, 1025), "b"))
	c.want(http.StatusRequestEntityTooLarge, "POST", eventsPath(testRoom), upload(make([]byte, 1024), "b", "c", "d"))

	c.want(http.StatusInsufficientStorage, "POST", eventsPath(testRoom), upload(testBlob, "b", "c", "d"))
	if events, _, _ := c.page(0, ""); len(events) != 1 {
		t.Fatalf("a refused batch was partly stored: %d events", len(events))
	}
	c.upload("b", "c")
	if got := fmt.Sprint(c.upload("c", "a")); got != "[3 1]" {
		t.Fatalf("repeating uploads to a full room = %s, want [3 1]", got)
	}
}

func TestPaging(t *testing.T) {
	c := newRoomClient(t, testConfig())
	ids := numberedIDs(maxPageEvents + 1)
	c.upload(ids[:maxPageEvents]...)
	if events, _, more := c.page(0, ""); len(events) != maxPageEvents || more {
		t.Fatalf("exactly one page: %d events, more %v", len(events), more)
	}
	c.upload(ids[maxPageEvents])
	events, mark, more := c.page(0, "")
	if len(events) != maxPageEvents || !more {
		t.Fatalf("first page: %d events, more %v", len(events), more)
	}
	events, mark, more = c.page(events[len(events)-1].Seq, mark)
	if len(events) != 1 || more || events[0].ID != ids[maxPageEvents] {
		t.Fatalf("second page: %v, more %v", events, more)
	}
	if body := c.do("GET", eventsPath(testRoom)+"?after=201&mark="+mark, nil).Body.String(); !strings.Contains(body, `"events":[]`) {
		t.Fatalf("empty page = %s, want an empty array", body)
	}
}

func TestLargeEventsAreSplitAcrossPages(t *testing.T) {
	cfg := testConfig()
	cfg.maxBodyBytes, cfg.maxBlobBytes = 8<<20, maxPageBytes+1
	c := newRoomClient(t, cfg)
	c.want(http.StatusOK, "POST", eventsPath(testRoom), upload(make([]byte, maxPageBytes+1), "huge"))
	c.upload("small")

	events, mark, more := c.page(0, "")
	if len(events) != 1 || events[0].ID != "huge" || !more {
		t.Fatalf("first page: %d events, more %v", len(events), more)
	}
	events, _, more = c.page(1, mark)
	if len(events) != 1 || events[0].ID != "small" || more {
		t.Fatalf("second page: %d events, more %v", len(events), more)
	}
}

func TestRestartKeepsRoomsAndSeq(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "with space?.db")
	c, st := newClient(t, testConfig(), dbPath)
	c.want(http.StatusCreated, "POST", "/v1/rooms", map[string]string{"room": testRoom})
	c.upload("a", "b")
	if err := st.close(); err != nil {
		t.Fatal(err)
	}

	c, _ = newClient(t, testConfig(), dbPath)
	if got := fmt.Sprint(c.upload("b", "c")); got != "[2 3]" {
		t.Fatalf("seqs after restart = %s, want [2 3]", got)
	}
	if events, _, _ := c.page(0, ""); len(events) != 3 || !bytes.Equal(events[0].Blob, testBlob) {
		t.Fatalf("events after restart: %v", events)
	}
	c.token = strings.Repeat("c3", 32)
	c.want(http.StatusUnauthorized, "GET", eventsPath(testRoom), nil)
}

func TestRestoredBackupIsDetected(t *testing.T) {
	dir := t.TempDir()
	livePath, restoredPath := filepath.Join(dir, "live.db"), filepath.Join(dir, "restored.db")
	c, st := newClient(t, testConfig(), livePath)
	c.want(http.StatusCreated, "POST", "/v1/rooms", map[string]string{"room": testRoom})
	c.upload("a", "b")
	_, backupMark, _ := c.page(0, "")
	if err := st.close(); err != nil {
		t.Fatal(err)
	}
	backup, err := os.ReadFile(livePath)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(restoredPath, backup, 0o600); err != nil {
		t.Fatal(err)
	}

	c, _ = newClient(t, testConfig(), livePath)
	c.upload("lost-1", "lost-2", "lost-3")
	_, liveMark, _ := c.page(2, backupMark)
	c.page(5, liveMark)

	c, _ = newClient(t, testConfig(), restoredPath)
	pastRestore := eventsPath(testRoom) + "?after=5&mark=" + liveMark
	c.want(http.StatusConflict, "GET", pastRestore, nil)
	c.upload("lost-2", "lost-1", "lost-3")
	c.want(http.StatusConflict, "GET", pastRestore, nil)
	if events, _, _ := c.page(2, backupMark); len(events) != 3 {
		t.Fatalf("a phone in step with the backup got %d events, want 3", len(events))
	}
}

func TestRequestLimit(t *testing.T) {
	cfg := testConfig()
	cfg.requestsPerMinute = 3
	c := newRoomClient(t, cfg)
	c.page(0, "")
	c.page(0, "")
	rec := c.want(http.StatusTooManyRequests, "GET", eventsPath(testRoom), nil)
	if rec.Header().Get("Retry-After") != "20" || rec.Header().Get("Access-Control-Allow-Origin") != "*" {
		t.Fatalf("headers = %v", rec.Header())
	}
	if rec := c.do("OPTIONS", eventsPath(testRoom), nil); rec.Code != http.StatusNoContent {
		t.Fatalf("preflight counted against the limit: %d", rec.Code)
	}
	c.want(http.StatusOK, "GET", "/healthz", nil)
}

func TestLimiterRefillsAndForgetsIdleClients(t *testing.T) {
	l := newLimiter(2)
	a, b := netip.MustParsePrefix("192.0.2.1/32"), netip.MustParsePrefix("192.0.2.2/32")
	now := time.Now()
	for i, want := range []bool{true, true, false} {
		if ok, _ := l.allow(a, now); ok != want {
			t.Fatalf("request %d allowed = %v", i, ok)
		}
	}
	if ok, _ := l.allow(b, now); !ok {
		t.Fatal("one client used up another's requests")
	}
	if ok, _ := l.allow(a, now.Add(30*time.Second)); !ok {
		t.Fatal("no request allowed after waiting for a refill")
	}
	l.allow(a, now.Add(80*time.Second))
	if len(l.buckets) != 1 {
		t.Fatalf("%d clients kept, want only the active one", len(l.buckets))
	}
}

func TestClientAddress(t *testing.T) {
	for _, tc := range []struct {
		name, remote string
		forwarded    []string
		hops         int
		want         string
	}{
		{"header ignored by default", "192.0.2.1:99", []string{"198.51.100.7"}, 0, "192.0.2.1/32"},
		{"forged entries skipped", "10.0.0.1:99", []string{"203.0.113.9, 198.51.100.7"}, 1, "198.51.100.7/32"},
		{"two proxies, two headers", "10.0.0.1:99", []string{"203.0.113.9, 198.51.100.7", "10.0.0.2"}, 2, "198.51.100.7/32"},
		{"header missing", "10.0.0.1:99", nil, 1, "10.0.0.1/32"},
		{"header unusable", "10.0.0.1:99", []string{"unknown"}, 1, "10.0.0.1/32"},
		{"IPv6 network", "[2001:db8:1:2:3::4]:99", nil, 0, "2001:db8:1:2::/64"},
		{"mapped IPv4", "[::ffff:192.0.2.1]:99", nil, 0, "192.0.2.1/32"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			r := &http.Request{RemoteAddr: tc.remote, Header: http.Header{"X-Forwarded-For": tc.forwarded}}
			if got := clientPrefix(r, tc.hops).String(); got != tc.want {
				t.Fatalf("got %s, want %s", got, tc.want)
			}
		})
	}
}
