package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"math/rand/v2"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/gabriel-vasile/mimetype"
)

var extPattern = regexp.MustCompile(`^[a-z0-9]{1,10}$`)

// noVideo is yt-dlp's error for a photo in an Instagram post, its picture is saved all the same
var noVideo = regexp.MustCompile(`(?m)^ERROR: .*No video formats found!.*\n?`)

var errTooLarge = errors.New("file too large")

func (s *server) handleUpload(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, s.maxSize+1<<20) // 1 MiB for multipart headers
	mr, err := r.MultipartReader()
	if err != nil {
		fail(w, http.StatusBadRequest, "multipart body required", nil)
		return
	}

	part, err := mr.NextPart()
	for err == nil && (part.FormName() != "file" || part.FileName() == "") {
		part, err = mr.NextPart()
	}

	var tooBig *http.MaxBytesError
	if errors.As(err, &tooBig) {
		fail(w, http.StatusRequestEntityTooLarge, "file too large", nil)
		return
	}

	if err != nil {
		fail(w, http.StatusBadRequest, "file field is required", nil)
		return
	}

	tmp, err := os.CreateTemp(s.tmp, "upload-*")
	if err != nil {
		fail(w, http.StatusInternalServerError, "upload failed", err)
		return
	}
	defer os.Remove(tmp.Name())

	n, err := io.Copy(tmp, io.LimitReader(part, s.maxSize+1))
	if closeErr := tmp.Close(); closeErr != nil {
		fail(w, http.StatusInternalServerError, "upload failed", closeErr)
		return
	}

	if n > s.maxSize || errors.As(err, &tooBig) {
		fail(w, http.StatusRequestEntityTooLarge, "file too large", nil)
		return
	}

	if err != nil {
		fail(w, http.StatusBadRequest, "upload failed", nil)
		return
	}

	f, err := s.store(tmp.Name(), part.FileName(), "uploaded")
	if err != nil {
		failStore(w, err)
		return
	}

	writeJSON(w, http.StatusCreated, f)
}

func (s *server) handleFetch(w http.ResponseWriter, r *http.Request) {
	var body struct {
		URL string `json:"url"`
	}

	if err := json.NewDecoder(io.LimitReader(r.Body, 64<<10)).Decode(&body); err != nil {
		fail(w, http.StatusBadRequest, "invalid json", nil)
		return
	}

	raw := strings.TrimSpace(body.URL)
	u, err := url.Parse(raw)
	if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" || u.User != nil {
		fail(w, http.StatusBadRequest, "unsupported url", nil)
		return
	}

	dir, err := os.MkdirTemp(s.tmp, "remote-*")
	if err != nil {
		fail(w, http.StatusInternalServerError, "download failed", err)
		return
	}
	defer os.RemoveAll(dir)

	ctx, cancel := context.WithTimeout(r.Context(), fetchTimeout)
	defer cancel()

	args := []string{
		"--force-ipv4",
		"--no-mtime",
		"--max-filesize", strconv.FormatInt(s.maxSize, 10),
		"--match-filters", "!is_live & !was_live",
		"-S", "vcodec:h264",
		"-f", "bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/best",
		"--merge-output-format", "mp4",
		"-o", filepath.Join(dir, "%(playlist_index|0)s.%(ext)s"),
	}

	// an Instagram post is a playlist for yt-dlp, and a photo in it is a thumbnail of a video that isn't there
	host := strings.ToLower(u.Hostname())
	instagram := host == "instagram.com" || strings.HasSuffix(host, ".instagram.com")
	if instagram {
		args = append(args, "-I", "1:20", "--ignore-no-formats-error", "--write-thumbnail",
			"-o", "thumbnail:"+filepath.Join(dir, "%(playlist_index|0)s.photo.%(ext)s"))
	} else {
		args = append(args, "--no-playlist", "-I", "1")
	}

	cmd := exec.CommandContext(ctx, "yt-dlp", append(args, raw)...)

	// shortcut: on timeout only yt-dlp is killed and its ffmpeg child may linger; kill the process group if that shows up in practice
	cmd.WaitDelay = 5 * time.Second
	out, err := cmd.CombinedOutput()
	files := downloaded(dir)
	lower := strings.ToLower(string(out))
	tooLarge := strings.Contains(lower, "larger than max-filesize") || strings.Contains(lower, "file is larger than")

	if instagram {
		out = noVideo.ReplaceAll(out, nil)
		if len(files) > 0 && !bytes.Contains(out, []byte("ERROR: ")) {
			err = nil
		}
	}

	if (err != nil || len(files) == 0) && !tooLarge && ctx.Err() == nil {
		if photos := s.fetchPhotos(ctx, filepath.Join(dir, "photos"), raw); len(photos) > 0 {
			files, err = photos, nil
		}
	}

	switch {
	case errors.Is(err, exec.ErrNotFound):
		fail(w, http.StatusInternalServerError, "yt-dlp unavailable", err)
	case errors.Is(ctx.Err(), context.DeadlineExceeded):
		fail(w, http.StatusGatewayTimeout, "download timed out", fmt.Errorf("host %s", u.Hostname()))
	case tooLarge:
		fail(w, http.StatusRequestEntityTooLarge, "file too large", nil)
	case err != nil || len(files) == 0:
		fail(w, http.StatusBadGateway, "download failed: "+fetchReason(out, err), fmt.Errorf("host %s: %v, %d files: %s", u.Hostname(), err, len(files), tail(out)))
	default:
		s.storeFetched(w, files)
	}
}

// downloaded lists what yt-dlp left in dir, without the thumbnails of the videos
func downloaded(dir string) []string {
	all, _ := filepath.Glob(filepath.Join(dir, "*"))
	return slices.DeleteFunc(slices.Clone(all), func(path string) bool {
		index, _, photo := strings.Cut(path, ".photo.")
		return photo && slices.ContainsFunc(all, func(other string) bool {
			return strings.HasPrefix(other, index+".") && !strings.Contains(other, ".photo.")
		})
	})
}

// fetchPhotos asks gallery-dl for a post yt-dlp found no video in, like photos on X and TikTok
func (s *server) fetchPhotos(ctx context.Context, dir, link string) []string {
	cmd := exec.CommandContext(ctx, "gallery-dl",
		"--no-mtime",
		"--filesize-max", strconv.FormatInt(s.maxSize, 10),
		"--post-range", "1",
		"--range", "1-40",
		"-o", "audio=false",
		"-D", dir,
		link,
	)

	cmd.WaitDelay = 5 * time.Second
	out, err := cmd.Output()
	if err != nil {
		var stderr []byte
		var ee *exec.ExitError
		if errors.As(err, &ee) {
			stderr = ee.Stderr
		}

		slog.Warn("gallery-dl failed", "err", err, "stderr", tail(stderr))
		return nil
	}

	// it prints the path of every saved file, in the order of the post
	var photos []string
	for line := range strings.Lines(string(out)) {
		path := strings.TrimSpace(line)
		if fi, err := os.Stat(path); err == nil && fi.Mode().IsRegular() {
			photos = append(photos, path)
		}
	}

	return photos
}

// storeFetched publishes all files or none, several of them become an album
func (s *server) storeFetched(w http.ResponseWriter, paths []string) {
	var list []fileInfo
	for _, path := range paths {
		f, err := s.store(path, path, "fetched")
		if err != nil {
			for _, f := range list {
				if err := s.remove(f.Name, "failed fetch"); err != nil {
					slog.Error("delete failed", "err", err)
				}
			}

			failStore(w, err)
			return
		}

		list = append(list, f)
	}

	if len(list) == 1 {
		writeJSON(w, http.StatusCreated, list[0])
		return
	}

	writeJSON(w, http.StatusCreated, s.album(list))
}

// fetchReason tells the client why yt-dlp failed: its last ERROR: line, else a guess
func fetchReason(out []byte, err error) string {
	lines := strings.Split(string(out), "\n")
	for i := len(lines) - 1; i >= 0; i-- {
		if msg, ok := strings.CutPrefix(strings.TrimSpace(lines[i]), "ERROR: "); ok {
			return msg[:min(len(msg), 300)]
		}
	}

	if err != nil {
		return err.Error()
	}

	return "nothing downloaded (live stream?)"
}

// store is the shared tail of upload and fetch: pick extension, publish
func (s *server) store(path, originalName, event string) (fileInfo, error) {
	ext, err := pickExt(path, originalName)
	if err != nil {
		return fileInfo{}, err
	}

	// CreateTemp makes 0600, but Caddy runs as another user and must read the file
	if err := os.Chmod(path, 0o644); err != nil {
		return fileInfo{}, err
	}

	fi, err := os.Stat(path)
	if err != nil {
		return fileInfo{}, err
	}

	if fi.Size() > s.maxSize {
		return fileInfo{}, errTooLarge
	}

	name, err := s.publish(path, ext)
	if err != nil {
		return fileInfo{}, err
	}

	f, err := s.describe(name)
	if err != nil {
		return fileInfo{}, err
	}

	slog.Info(event, "name", name, "mime", f.MIME, "size", f.Size)

	return f, nil
}

func failStore(w http.ResponseWriter, err error) {
	if errors.Is(err, errTooLarge) {
		fail(w, http.StatusRequestEntityTooLarge, "file too large", nil)
		return
	}

	fail(w, http.StatusInternalServerError, "file save failed", err)
}

// pickExt keeps a sane extension from the original name, otherwise sniffs the content
func pickExt(path, originalName string) (string, error) {
	ext := strings.ToLower(strings.TrimPrefix(filepath.Ext(originalName), "."))
	if extPattern.MatchString(ext) && ext != "bin" {
		return ext, nil
	}

	m, err := mimetype.DetectFile(path)
	if err != nil {
		return "", err
	}

	ext = strings.TrimPrefix(m.Extension(), ".")
	if ext == "" || m.Is("application/octet-stream") {
		ext = "bin"
	}

	return ext, nil
}

// publish hard-links the file under a free random name; Link fails on an existing name, so no lock is needed
func (s *server) publish(path, ext string) (string, error) {
	const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
	code := make([]byte, s.NameLength)

	for range 100 {
		for i := range code {
			code[i] = alphabet[rand.IntN(len(alphabet))]
		}

		name := string(code) + "." + ext
		if err := os.Link(path, filepath.Join(s.files, name)); !os.IsExist(err) {
			return name, err
		}
	}

	return "", errors.New("no free name after 100 attempts")
}
