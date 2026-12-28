package main

import (
	"cmp"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"mime"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
)

// stemPattern is a new name without the extension
var stemPattern = regexp.MustCompile(`^[A-Za-z0-9_-]{1,64}$`)

type fileInfo struct {
	Name         string `json:"name"`
	URL          string `json:"url"`
	ThumbnailURL string `json:"thumbnailUrl"`
	DeleteURL    string `json:"deleteUrl"`
	MIME         string `json:"mime"`
	Size         int64  `json:"size"`
	Modified     int64  `json:"modified"` // unix milliseconds, file mtime
}

// describe builds the API view of a published file from disk; nothing else is stored
func (s *server) describe(name string) (fileInfo, error) {
	path := filepath.Join(s.files, name)
	fi, err := os.Stat(path)
	if err != nil {
		return fileInfo{}, err
	}

	return fileInfo{
		Name:         name,
		URL:          s.BaseURL + "/" + name,
		ThumbnailURL: s.thumbnailURL(name),
		DeleteURL:    s.BaseURL + "/api/delete/" + name + "/" + s.deleteCode(name),
		MIME:         contentType(path),
		Size:         fi.Size(),
		Modified:     fi.ModTime().UnixMilli(),
	}, nil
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

// existing splits an album name like "a.png,b.mp4" and leaves out the files that are gone
func (s *server) existing(name string) []string {
	var names []string
	for part := range strings.SplitSeq(name, ",") {
		if s.exists(part) && !slices.Contains(names, part) {
			names = append(names, part)
		}
	}

	return names
}

// handleDeleteLink is a GET so Chatterino and ShareX can open it in a browser
func (s *server) handleDeleteLink(w http.ResponseWriter, r *http.Request) {
	name := r.PathValue("name")
	names := s.existing(name)
	if len(names) == 0 {
		fail(w, http.StatusNotFound, "not found", nil)
		return
	}

	if !hmac.Equal([]byte(r.PathValue("code")), []byte(s.deleteCode(name))) {
		fail(w, http.StatusForbidden, "invalid delete code", nil)
		return
	}

	for _, name := range names {
		if err := s.remove(name, "link"); err != nil {
			fail(w, http.StatusInternalServerError, "delete failed", err)
			return
		}
	}

	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	fmt.Fprintf(w, "Deleted %s\n", strings.Join(names, ", "))
}

func (s *server) handleAPIDelete(w http.ResponseWriter, r *http.Request) {
	names := s.existing(r.PathValue("name"))
	if len(names) == 0 {
		fail(w, http.StatusNotFound, "not found", nil)
		return
	}

	for _, name := range names {
		if err := s.remove(name, "api"); err != nil {
			fail(w, http.StatusInternalServerError, "delete failed", err)
			return
		}
	}

	w.WriteHeader(http.StatusNoContent)
}

// handleList feeds the gallery, newest first
func (s *server) handleList(w http.ResponseWriter, r *http.Request) {
	entries, err := os.ReadDir(s.files)
	if err != nil {
		fail(w, http.StatusInternalServerError, "list failed", err)
		return
	}

	list := []fileInfo{}
	for _, e := range entries {
		if !s.exists(e.Name()) {
			continue
		}

		if f, err := s.describe(e.Name()); err == nil {
			list = append(list, f)
		}
	}

	slices.SortFunc(list, func(a, b fileInfo) int { return cmp.Compare(b.Modified, a.Modified) })

	// the page checks the size itself: a 413 in the middle of an upload reaches the browser as a broken connection
	w.Header().Set("X-Max-File-Size", strconv.FormatInt(s.maxSize, 10))
	writeJSON(w, http.StatusOK, list)
}

// handleRename changes the name but keeps the extension, which sets the Content-Type
func (s *server) handleRename(w http.ResponseWriter, r *http.Request) {
	name := r.PathValue("name")
	if !s.exists(name) {
		fail(w, http.StatusNotFound, "not found", nil)
		return
	}

	var body struct {
		Name string `json:"name"`
	}

	if err := json.NewDecoder(io.LimitReader(r.Body, 4<<10)).Decode(&body); err != nil {
		fail(w, http.StatusBadRequest, "invalid json", nil)
		return
	}

	if !stemPattern.MatchString(body.Name) {
		fail(w, http.StatusBadRequest, "invalid name", nil)
		return
	}

	// Link fails on an existing name, so a rename never overwrites another file
	newName := body.Name + filepath.Ext(name)
	if newName != name {
		err := os.Link(filepath.Join(s.files, name), filepath.Join(s.files, newName))
		if os.IsExist(err) {
			fail(w, http.StatusConflict, "name taken", nil)
			return
		}

		if err != nil {
			fail(w, http.StatusInternalServerError, "rename failed", err)
			return
		}

		if err := os.Remove(filepath.Join(s.files, name)); err != nil {
			fail(w, http.StatusInternalServerError, "rename failed", err)
			return
		}

		slog.Info("renamed", "from", name, "to", newName)
	}

	f, err := s.describe(newName)
	if err != nil {
		fail(w, http.StatusInternalServerError, "rename failed", err)
		return
	}

	writeJSON(w, http.StatusOK, f)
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
