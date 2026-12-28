# Jiral

A private file host for one person. Uploading needs a token, opening a file only needs the link. There is no database, just a folder with files.

Upload from the web page, ShareX, Chatterino or anything that can send a POST request. Jiral can also download videos, photo posts and files from a link with yt-dlp and gallery-dl. Links posted in Chatterino get a card with an animated preview.

Ctrl+V on the page uploads a file, saves text as a `.txt` or downloads what a link points to.

Several files can share one link, an album: `https://files.example.com/Ab3.png,Xy7.mp4`. It opens as a gallery to swipe through, or as a list. The page copies such a link when you upload a few files at once, download a post with several photos or pick files with Select in Files. Select can also delete the picked files. An album exists only in its link, so a deleted or renamed file just drops out of it.

To clear out old files, press Clean up in Files and swipe: left to delete, right to keep, up to decide later. Nothing is deleted until you confirm the list at the end.

Caddy serves the files and the web page. A small Go service does the rest.

## Install

Needs Go 1.25+, Caddy, `yt-dlp` and `ffmpeg` (7.1+ for HEIC previews). For photos from X and TikTok add `gallery-dl`, for Instagram install yt-dlp with `curl-cffi`:

```bash
pip install -U "yt-dlp[default,curl-cffi]" gallery-dl
```

```bash
git clone https://github.com/FrostyDeFreeze/jiral
cd jiral
go build -o jiral .
cp config.example.json config.json
```

1. Set `baseUrl` and `apiToken` in `config.json`. `openssl rand -hex 32` makes a good token.
2. Copy the site block from `examples/Caddyfile` into your Caddy config, change the domain and reload Caddy.
3. Start the service:

```bash
cp examples/jiral.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now jiral
```

Both example files expect the project in `/root/projects/jiral`, so change the paths if yours is elsewhere. Caddy must be able to read `web` and `data/files`. Under `/root` that means running Caddy as root.

## Config

| Field           | Default          | What it does                                                     |
| --------------- | ---------------- | ---------------------------------------------------------------- |
| `addr`          | `127.0.0.1:7000` | Address the Go service listens on                                |
| `baseUrl`       | `http://<addr>`  | Public address used in links                                     |
| `apiToken`      | required         | Password for the page and the API. A new one breaks delete links |
| `dataDir`       | `./data`         | Where files are kept                                             |
| `nameLength`    | `3`              | Length of generated names, from 1 to 32                          |
| `maxFileSizeMB` | `256`            | Size limit for uploads and downloads                             |

## API

| Request                         | What it does                                      |
| ------------------------------- | ------------------------------------------------- |
| `POST /api/upload`              | Uploads the multipart field `file`                |
| `POST /api/fetch`               | Downloads what `{"url": "..."}` links to          |
| `GET /api/files`                | Lists all files, newest first                     |
| `POST /api/rename/{name}`       | Renames to `{"name": "new"}`, keeps the extension |
| `DELETE /api/delete/{name}`     | Deletes a file                                    |
| `GET /api/delete/{name}/{code}` | Deletes a file by its `deleteUrl`, no token       |
| `GET /api/thumbnail/{name}`     | WebP preview of an image or video, no token       |

Send the token in a header:

```bash
curl -H "Authorization: Bearer $TOKEN" -F file=@cat.png https://files.example.com/api/upload
```

```json
{
	"name": "Ab3.png",
	"url": "https://files.example.com/Ab3.png",
	"thumbnailUrl": "https://files.example.com/api/thumbnail/Ab3.png",
	"deleteUrl": "https://files.example.com/api/delete/Ab3.png/xxxxxxxxxx",
	"mime": "image/png",
	"size": 12345,
	"modified": 1764590000000
}
```

A post with several files comes back as an album: the same fields for the album link, plus `files` with each file. Deleting an album deletes its files.

Errors look like `{"error": "..."}`. After a rename the old link and the old `deleteUrl` stop working.

## ShareX and Chatterino

For ShareX, put your domain and token into `examples/sharex.sxcu` and import it.

For Chatterino, fill in the image uploader settings:

```text
Request URL: https://files.example.com/api/upload
Form field: file
Extra headers: Authorization: Bearer <apiToken>
Image link: {url}
Deletion link: {deleteUrl}
```

Chatterino shows a card for every Jiral link. To use an image as `og:image` on another site, add `?raw` to its link: `https://files.example.com/Ab3.png?raw`.
