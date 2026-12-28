package main

import (
	"fmt"
	"html/template"
	"log/slog"
	"net/http"
	"path"
	"path/filepath"
	"strings"
)

// album is several files behind one link, https://host/a.png,b.mp4. It exists only in the link.
// The fields match fileInfo, so a client that knows nothing about albums can use it as a file
type album struct {
	fileInfo
	Files []fileInfo `json:"files"`
}

func (s *server) album(files []fileInfo) album {
	names := make([]string, len(files))
	a := album{Files: files}

	for i, f := range files {
		names[i] = f.Name
		a.Size += f.Size
		a.Modified = max(a.Modified, f.Modified)
		if a.ThumbnailURL == "" && isMedia(f.MIME) {
			a.ThumbnailURL = f.ThumbnailURL
		}
	}

	a.Name = strings.Join(names, ",")
	a.URL = s.BaseURL + "/" + a.Name
	a.DeleteURL = s.BaseURL + "/api/delete/" + a.Name + "/" + s.deleteCode(a.Name)
	a.MIME = "text/html"

	return a
}

// Icons are from Lucide, ISC license, https://lucide.dev
var albumPage = template.Must(template.New("album").Funcs(template.FuncMap{
	"size":  humanSize,
	"media": func(f fileInfo) bool { return isMedia(f.MIME) || isAudio(f.MIME) },
	"ext":   func(f fileInfo) string { return strings.TrimPrefix(path.Ext(f.Name), ".") },
	"thumb": func(f fileInfo) string {
		if strings.HasPrefix(f.MIME, "image/svg") { // ffmpeg can't read it
			return "/" + f.Name
		}

		return "/api/thumbnail/" + f.Name
	},
	"kind": func(f fileInfo) string {
		kind, _, _ := strings.Cut(f.MIME, "/")
		if ext := strings.ToLower(path.Ext(f.Name)); ext == ".heic" || ext == ".heif" {
			kind = "heic"
		}

		return kind
	},
}).Parse(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0b0b0b">
<title>{{.Title}} · Jiral</title>
<meta property="og:title" content="{{.Title}}">
<meta property="og:description" content="{{size .Size}}">
{{- if .Image}}
<meta property="og:image" content="{{.Image}}">
<meta name="twitter:card" content="summary_large_image">
{{- end}}
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
<link rel="stylesheet" href="/assets/style.css">
<script src="/assets/album.js" defer></script>
</head>
<body>
<header>
<div class="wrap top">
<a class="logo" href="/" aria-label="Jiral">Ji<b>ral</b></a>
<h1 class="album-title"><b id="count" role="status">{{.Title}}</b> <span>{{size .Size}}</span></h1>
<button class="album-toggle" id="toggle" hidden>Show all</button>
</div>
</header>
<main class="album{{if gt (len .Files) 1}} gallery{{end}}" id="album">
<div class="slides wrap" id="slides">
{{- range .Files}}
<figure class="card">
{{- $kind := kind .}}
{{- if eq $kind "image"}}
<a class="stage" href="/{{.Name}}" target="_blank" rel="noopener"><img src="/{{.Name}}" alt="{{.Name}}" loading="lazy" draggable="false"></a>
{{- else if eq $kind "heic"}}
<a class="stage" href="/{{.Name}}" target="_blank" rel="noopener"><picture><source type="image/heic" srcset="/{{.Name}}"><img src="/api/thumbnail/{{.Name}}" alt="{{.Name}}" loading="lazy" draggable="false"></picture></a>
{{- else if eq $kind "video"}}
<div class="stage"><video src="/{{.Name}}#t=0.1" controls playsinline preload="metadata"></video></div>
{{- else if eq $kind "audio"}}
<div class="stage sound"><img src="/api/thumbnail/{{.Name}}" alt="" loading="lazy" draggable="false" onerror="this.remove()"><audio src="/{{.Name}}" controls preload="metadata"></audio></div>
{{- else}}
<a class="stage plain" href="/{{.Name}}" target="_blank" rel="noopener" aria-label="Open {{.Name}}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg></a>
{{- end}}
<figcaption>
<a class="album-name" href="/{{.Name}}" target="_blank" rel="noopener">{{.Name}}</a>
<span class="meta">{{size .Size}}</span>
<a class="icon" href="/{{.Name}}" download="{{.Name}}" title="Download" aria-label="Download {{.Name}}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/></svg></a>
</figcaption>
</figure>
{{- end}}
</div>
<button class="arrow" id="prev" aria-label="Previous" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
<button class="arrow" id="next" aria-label="Next" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>
<div class="strip" id="strip">
{{- range .Files}}
<button aria-label="Show {{.Name}}">{{if media .}}<img src="{{thumb .}}" alt="{{ext .}}" loading="lazy" draggable="false" onerror="this.replaceWith(this.alt)">{{else}}{{ext .}}{{end}}</button>
{{- end}}
</div>
</main>
</body>
</html>
`))

// handleAlbum shows the files of a link like /a.png,b.mp4, without those that are gone
func (s *server) handleAlbum(w http.ResponseWriter, r *http.Request, name string) {
	var files []fileInfo
	for _, name := range s.existing(name) {
		if f, err := s.describe(name); err == nil {
			files = append(files, f)
		}
	}

	if len(files) == 0 {
		fail(w, http.StatusNotFound, "not found", nil)
		return
	}

	page := struct {
		album
		Title, Image string
	}{album: s.album(files), Title: fmt.Sprintf("%d files", len(files))}
	if len(files) == 1 {
		page.Title = "1 file"
	}

	page.Image = page.ThumbnailURL
	if chatterinoImages[files[0].MIME] {
		page.Image = files[0].URL + "?raw" // the picture itself, a preview only where it has to be small
	}

	// nothing but songs, so the first cover will do
	for _, f := range files {
		if page.Image == "" && isAudio(f.MIME) && s.hasCover(r.Context(), filepath.Join(s.files, f.Name)) {
			page.Image = f.ThumbnailURL
		}
	}

	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	if err := albumPage.Execute(w, page); err != nil {
		slog.Error("album failed", "name", page.Name, "err", err)
	}
}
