package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"
)

const (
	envPrefix       = "SPLITREK_"
	shutdownTimeout = 15 * time.Second
)

type config struct {
	addr              string
	dbPath            string
	maxBodyBytes      int64
	maxBlobBytes      int
	maxRoomEvents     int64
	requestsPerMinute int
	proxyHops         int
}

func main() {
	log := slog.New(slog.NewTextHandler(os.Stderr, nil))
	cfg, err := loadConfig(os.Args[1:], os.LookupEnv)
	if errors.Is(err, flag.ErrHelp) {
		return
	}
	if err == nil {
		err = run(cfg, log)
	}
	if err != nil {
		log.Error("server stopped", "error", err)
		os.Exit(1)
	}
}

func loadConfig(args []string, lookupEnv func(string) (string, bool)) (config, error) {
	var cfg config
	fs := flag.NewFlagSet("splitrek-server", flag.ContinueOnError)
	fs.StringVar(&cfg.addr, "addr", ":8080", "listen address")
	fs.StringVar(&cfg.dbPath, "db", "splitrek.db", "SQLite file")
	fs.Int64Var(&cfg.maxBodyBytes, "max-body-bytes", 4<<20, "largest request body")
	fs.IntVar(&cfg.maxBlobBytes, "max-blob-bytes", 64<<10, "largest encrypted event, after base64 decoding")
	fs.Int64Var(&cfg.maxRoomEvents, "max-room-events", 10000, "most events one room can hold")
	fs.IntVar(&cfg.requestsPerMinute, "requests-per-minute", 300, "requests allowed per client address per minute")
	fs.IntVar(&cfg.proxyHops, "proxy-hops", 0, "trusted reverse proxies that append to X-Forwarded-For; 0 ignores the header")
	if err := fs.Parse(args); err != nil {
		return config{}, err
	}
	if fs.NArg() > 0 {
		return config{}, fmt.Errorf("unexpected argument %q", fs.Arg(0))
	}

	setByFlag := map[string]bool{}
	fs.Visit(func(f *flag.Flag) { setByFlag[f.Name] = true })
	var errs []error
	fs.VisitAll(func(f *flag.Flag) {
		name := envPrefix + strings.ToUpper(strings.ReplaceAll(f.Name, "-", "_"))
		if value, ok := lookupEnv(name); ok && !setByFlag[f.Name] {
			if err := fs.Set(f.Name, value); err != nil {
				errs = append(errs, fmt.Errorf("%s: %w", name, err))
			}
		}
	})
	if err := errors.Join(errs...); err != nil {
		return config{}, err
	}

	if cfg.dbPath == "" {
		return config{}, errors.New("db must not be empty")
	}
	if cfg.maxBodyBytes < 1 || cfg.maxBlobBytes < minBlobBytes || cfg.maxRoomEvents < 1 || cfg.requestsPerMinute < 1 {
		return config{}, fmt.Errorf("limits must be positive, and max-blob-bytes at least %d", minBlobBytes)
	}
	if cfg.proxyHops < 0 {
		return config{}, errors.New("proxy-hops must not be negative")
	}
	return cfg, nil
}

func run(cfg config, log *slog.Logger) (err error) {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	st, err := openStore(ctx, cfg.dbPath)
	if err != nil {
		return err
	}
	defer func() { err = errors.Join(err, st.close()) }()

	handler, err := newHandler(cfg, st, log)
	if err != nil {
		return err
	}
	srv := &http.Server{
		Handler:           handler,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       2 * time.Minute,
		WriteTimeout:      2 * time.Minute,
		IdleTimeout:       2 * time.Minute,
		MaxHeaderBytes:    16 << 10,
		ErrorLog:          slog.NewLogLogger(log.Handler(), slog.LevelWarn),
	}

	listener, err := net.Listen("tcp", cfg.addr)
	if err != nil {
		return fmt.Errorf("listen: %w", err)
	}
	log.Info("listening", "addr", listener.Addr().String(), "db", cfg.dbPath)

	served := make(chan error, 1)
	go func() { served <- srv.Serve(listener) }()

	select {
	case err := <-served:
		return fmt.Errorf("serve: %w", err)
	case <-ctx.Done():
	}
	stop()
	log.Info("shutting down")

	shutdownCtx, cancel := context.WithTimeout(context.Background(), shutdownTimeout)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		return fmt.Errorf("shut down: %w", errors.Join(err, srv.Close()))
	}
	return nil
}
