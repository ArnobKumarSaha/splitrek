package main

import (
	"math"
	"net/http"
	"net/netip"
	"strings"
	"sync"
	"time"
)

type bucket struct {
	tokens  float64
	updated time.Time
}

type limiter struct {
	mu        sync.Mutex
	perMinute float64
	buckets   map[netip.Prefix]bucket
	lastSweep time.Time
}

func newLimiter(perMinute int) *limiter {
	return &limiter{perMinute: float64(perMinute), buckets: map[netip.Prefix]bucket{}}
}

func (l *limiter) allow(client netip.Prefix, now time.Time) (ok bool, retryAfterSeconds int) {
	l.mu.Lock()
	defer l.mu.Unlock()

	// A bucket idle for a minute is full again, the same as having none.
	if now.Sub(l.lastSweep) >= time.Minute {
		for key, b := range l.buckets {
			if now.Sub(b.updated) >= time.Minute {
				delete(l.buckets, key)
			}
		}
		l.lastSweep = now
	}

	b, known := l.buckets[client]
	if !known {
		b = bucket{tokens: l.perMinute, updated: now}
	}
	b.tokens = min(l.perMinute, b.tokens+now.Sub(b.updated).Minutes()*l.perMinute)
	b.updated = now
	if b.tokens >= 1 {
		b.tokens--
		ok = true
	} else {
		retryAfterSeconds = int(math.Ceil((1 - b.tokens) / l.perMinute * 60))
	}
	l.buckets[client] = b
	return ok, retryAfterSeconds
}

func clientPrefix(r *http.Request, proxyHops int) netip.Prefix {
	addr := parseAddr(r.RemoteAddr)
	if proxyHops > 0 {
		// Entries left of the ones our own proxies appended are written by the client and can be forged.
		forwarded := strings.Split(strings.Join(r.Header.Values("X-Forwarded-For"), ","), ",")
		if i := len(forwarded) - proxyHops; i >= 0 {
			if a := parseAddr(strings.TrimSpace(forwarded[i])); a.IsValid() {
				addr = a
			}
		}
	}
	bits := addr.BitLen()
	if addr.Is6() {
		// One IPv6 customer usually holds a whole /64.
		bits = 64
	}
	return netip.PrefixFrom(addr, bits).Masked()
}

func parseAddr(s string) netip.Addr {
	addr, err := netip.ParseAddr(s)
	if err != nil {
		addrPort, err := netip.ParseAddrPort(s)
		if err != nil {
			return netip.Addr{}
		}
		addr = addrPort.Addr()
	}
	return addr.Unmap().WithZone("")
}
