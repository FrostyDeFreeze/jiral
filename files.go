package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"fmt"
	"io"
	"log/slog"
	"mime"
	"net/http"
	"os"
	"path/filepath"
	"strings"
)

type fileInfo struct {
	Name         string `json:"name"`
	URL          string `json:"url"`
	ThumbnailURL string `json:"thumbnailUrl"`
	DeleteURL    string `json:"deleteUrl"`
	MIME         string `json:"mime"`
	Size         int64  `json:"size"`
}

// contentType matches what http.ServeContent sends: by extension, else by the first 512 bytes
func contentType(path string) string {
	if ct := mime.TypeByExtension(filepath.Ext(path)); ct != "" {
		return ct
	}

	f, err := os.Open(path)
	if err != nil {
		return "application/octet-stream"
	}
	defer f.Close()

	buf := make([]byte, 512)
	n, _ := io.ReadFull(f, buf)

	return http.DetectContentType(buf[:n])
}

// exists accepts only a plain file directly inside files/
func (s *server) exists(name string) bool {
	if name == "" || name[0] == '.' || strings.ContainsAny(name, `/\`) {
		return false
	}

	fi, err := os.Stat(filepath.Join(s.files, name))
	return err == nil && fi.Mode().IsRegular()
}

// handleDeleteLink is a GET so Chatterino and ShareX can open it in a browser
func (s *server) handleDeleteLink(w http.ResponseWriter, r *http.Request) {
	name := r.PathValue("name")
	if !s.exists(name) {
		fail(w, http.StatusNotFound, "not found", nil)
		return
	}

	if !hmac.Equal([]byte(r.PathValue("code")), []byte(s.deleteCode(name))) {
		fail(w, http.StatusForbidden, "invalid delete code", nil)
		return
	}

	if err := s.remove(name, "link"); err != nil {
		fail(w, http.StatusInternalServerError, "delete failed", err)
		return
	}

	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	fmt.Fprintf(w, "Deleted %s\n", name)
}

func (s *server) handleAPIDelete(w http.ResponseWriter, r *http.Request) {
	name := r.PathValue("name")
	if !s.exists(name) {
		fail(w, http.StatusNotFound, "not found", nil)
		return
	}

	if err := s.remove(name, "api"); err != nil {
		fail(w, http.StatusInternalServerError, "delete failed", err)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (s *server) remove(name, source string) error {
	if err := os.Remove(filepath.Join(s.files, name)); err != nil {
		return err
	}

	slog.Info("deleted", "name", name, "source", source)

	return nil
}

// deleteCode is stateless: a renamed file gets a new code, a new apiToken voids all codes
func (s *server) deleteCode(name string) string {
	mac := hmac.New(sha256.New, []byte(s.APIToken))
	mac.Write([]byte(name))

	return base64.RawURLEncoding.EncodeToString(mac.Sum(nil))[:10]
}
