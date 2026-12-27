package main

import (
	"context"
	"crypto/sha256"
	"crypto/subtle"
	"database/sql"
	"encoding/hex"
	"errors"
	"fmt"
	"net/url"

	_ "modernc.org/sqlite"
)

const (
	maxPageEvents = 200
	maxPageBytes  = 4 << 20
)

var (
	errNoRoom     = errors.New("no such room")
	errWrongToken = errors.New("wrong token")
	errRoomFull   = errors.New("room is full")
	errDiverged   = errors.New("the events up to this seq differ from the ones sent before")
)

const schema = `
CREATE TABLE IF NOT EXISTS rooms (
	key        INTEGER PRIMARY KEY,
	id         TEXT NOT NULL UNIQUE,
	token_hash BLOB NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS events (
	room_key INTEGER NOT NULL REFERENCES rooms (key),
	seq      INTEGER NOT NULL,
	id       TEXT NOT NULL,
	blob     BLOB NOT NULL,
	mark     TEXT NOT NULL,
	PRIMARY KEY (room_key, seq),
	UNIQUE (room_key, id)
) STRICT;`

type event struct {
	ID   string `json:"id"`
	Seq  int64  `json:"seq"`
	Blob []byte `json:"blob"`
}

type store struct {
	writer *sql.DB
	reader *sql.DB
}

func openStore(ctx context.Context, path string) (*store, error) {
	// A phone never re-uploads an event that got a seq, so a commit must survive power loss: synchronous stays FULL.
	dsn := "file:" + (&url.URL{Path: path}).EscapedPath() +
		"?_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)&_pragma=synchronous(FULL)&_pragma=foreign_keys(1)"
	writer, err := sql.Open("sqlite", dsn+"&_txlock=immediate")
	if err != nil {
		return nil, fmt.Errorf("open database: %w", err)
	}
	// SQLite allows one writer; queueing here avoids lock timeouts under parallel uploads.
	writer.SetMaxOpenConns(1)
	if _, err := writer.ExecContext(ctx, schema); err != nil {
		return nil, fmt.Errorf("create schema in %s: %w", path, errors.Join(err, writer.Close()))
	}
	reader, err := sql.Open("sqlite", dsn+"&_txlock=deferred&_pragma=query_only(1)")
	if err != nil {
		return nil, fmt.Errorf("open database for reading: %w", errors.Join(err, writer.Close()))
	}
	reader.SetMaxOpenConns(8)
	reader.SetMaxIdleConns(8)
	return &store{writer: writer, reader: reader}, nil
}

func (s *store) close() error {
	if err := errors.Join(s.reader.Close(), s.writer.Close()); err != nil {
		return fmt.Errorf("close database: %w", err)
	}
	return nil
}

func (s *store) ping(ctx context.Context) error {
	var one int
	if err := s.reader.QueryRowContext(ctx, `SELECT 1 FROM (SELECT COUNT(*) FROM sqlite_schema)`).Scan(&one); err != nil {
		return fmt.Errorf("query database: %w", err)
	}
	return nil
}

func (s *store) createRoom(ctx context.Context, room, token string) (created bool, err error) {
	hash := sha256.Sum256([]byte(token))
	res, err := s.writer.ExecContext(ctx,
		`INSERT INTO rooms (id, token_hash) VALUES (?, ?) ON CONFLICT (id) DO NOTHING`, room, hash[:])
	if err != nil {
		return false, fmt.Errorf("insert room: %w", err)
	}
	inserted, err := res.RowsAffected()
	if err != nil {
		return false, fmt.Errorf("insert room: %w", err)
	}
	if inserted == 1 {
		return true, nil
	}
	_, err = s.authenticate(ctx, room, token)
	return false, err
}

func (s *store) authenticate(ctx context.Context, room, token string) (roomKey int64, err error) {
	var want []byte
	err = s.reader.QueryRowContext(ctx, `SELECT key, token_hash FROM rooms WHERE id = ?`, room).Scan(&roomKey, &want)
	if errors.Is(err, sql.ErrNoRows) {
		return 0, errNoRoom
	}
	if err != nil {
		return 0, fmt.Errorf("look up room: %w", err)
	}
	got := sha256.Sum256([]byte(token))
	if subtle.ConstantTimeCompare(got[:], want) != 1 {
		return 0, errWrongToken
	}
	return roomKey, nil
}

func (s *store) appendEvents(ctx context.Context, roomKey int64, events []event, maxRoomEvents int64) ([]int64, error) {
	tx, err := s.writer.BeginTx(ctx, nil)
	if err != nil {
		return nil, fmt.Errorf("begin upload: %w", err)
	}
	defer tx.Rollback()

	var last int64
	var mark string
	err = tx.QueryRowContext(ctx,
		`SELECT seq, mark FROM events WHERE room_key = ? ORDER BY seq DESC LIMIT 1`, roomKey).Scan(&last, &mark)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return nil, fmt.Errorf("read last event: %w", err)
	}
	seqs := make([]int64, len(events))
	for i, e := range events {
		err := tx.QueryRowContext(ctx,
			`SELECT seq FROM events WHERE room_key = ? AND id = ?`, roomKey, e.ID).Scan(&seqs[i])
		if err == nil {
			continue
		}
		if !errors.Is(err, sql.ErrNoRows) {
			return nil, fmt.Errorf("look up event: %w", err)
		}
		if last >= maxRoomEvents {
			return nil, errRoomFull
		}
		last++
		mark = nextMark(mark, e.ID)
		if _, err := tx.ExecContext(ctx,
			`INSERT INTO events (room_key, seq, id, blob, mark) VALUES (?, ?, ?, ?, ?)`, roomKey, last, e.ID, e.Blob, mark); err != nil {
			return nil, fmt.Errorf("insert event: %w", err)
		}
		seqs[i] = last
	}
	if err := tx.Commit(); err != nil {
		return nil, fmt.Errorf("commit upload: %w", err)
	}
	return seqs, nil
}

// nextMark covers the ids of all events so far, so a room restored from a backup and filled again in another order differs.
func nextMark(mark, id string) string {
	sum := sha256.Sum256([]byte(mark + "/" + id))
	return hex.EncodeToString(sum[:])
}

func (s *store) eventsAfter(ctx context.Context, roomKey, after int64, afterMark string) (page []event, mark string, more bool, err error) {
	tx, err := s.reader.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return nil, "", false, fmt.Errorf("begin read: %w", err)
	}
	defer tx.Rollback()

	if after > 0 {
		err := tx.QueryRowContext(ctx, `SELECT mark FROM events WHERE room_key = ? AND seq = ?`, roomKey, after).Scan(&mark)
		if errors.Is(err, sql.ErrNoRows) || (err == nil && mark != afterMark) {
			return nil, "", false, errDiverged
		}
		if err != nil {
			return nil, "", false, fmt.Errorf("look up last event: %w", err)
		}
	}

	rows, err := tx.QueryContext(ctx,
		`SELECT id, seq, blob, mark FROM events WHERE room_key = ? AND seq > ? ORDER BY seq LIMIT ?`,
		roomKey, after, maxPageEvents+1)
	if err != nil {
		return nil, "", false, fmt.Errorf("read events: %w", err)
	}
	defer rows.Close()

	page = []event{}
	size := 0
	for rows.Next() {
		var e event
		var eventMark string
		if err := rows.Scan(&e.ID, &e.Seq, &e.Blob, &eventMark); err != nil {
			return nil, "", false, fmt.Errorf("read events: %w", err)
		}
		size += len(e.Blob)
		if len(page) == maxPageEvents || (len(page) > 0 && size > maxPageBytes) {
			return page, mark, true, nil
		}
		page = append(page, e)
		mark = eventMark
	}
	if err := rows.Err(); err != nil {
		return nil, "", false, fmt.Errorf("read events: %w", err)
	}
	return page, mark, false, nil
}
