package main

import (
	"bytes"
	"crypto/sha256"
	_ "embed"
	"encoding/base64"
	"fmt"
	"html/template"
	"net/http"
)

var (
	//go:embed join.html
	joinHTML string
	//go:embed join.css
	joinCSS string
	//go:embed join.js
	joinJS string
)

func newJoinHandler() (http.Handler, error) {
	tmpl, err := template.New("join").Parse(joinHTML)
	if err != nil {
		return nil, fmt.Errorf("parse join page: %w", err)
	}
	var page bytes.Buffer
	if err := tmpl.Execute(&page, map[string]any{"Style": template.CSS(joinCSS), "Script": template.JS(joinJS)}); err != nil {
		return nil, fmt.Errorf("render join page: %w", err)
	}
	policy := fmt.Sprintf(
		"default-src 'none'; script-src '%s'; style-src '%s'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
		cspHash(joinJS), cspHash(joinCSS))

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("Content-Type", "text/html; charset=utf-8")
		h.Set("Content-Security-Policy", policy)
		h.Set("Referrer-Policy", "no-referrer")
		h.Set("X-Robots-Tag", "noindex")
		h.Set("Cache-Control", "no-cache")
		_, _ = w.Write(page.Bytes())
	}), nil
}

func cspHash(source string) string {
	sum := sha256.Sum256([]byte(source))
	return "sha256-" + base64.StdEncoding.EncodeToString(sum[:])
}
