# imgur-downloader

Download every image in an Imgur album, from the browser. Plain HTML, CSS and JavaScript, with no dependencies and no build step.

**Demo:** https://kartikanand.github.io/imgur-downloader/

## Run locally

```sh
python3 -m http.server
```

Then open http://localhost:8000, enter your Imgur client ID and an album ID or URL (`imgur.com/a/<album_id>`). No client secret is needed. The client ID is sent only to Imgur and is not stored by the app.

**Download all** saves files one at a time. Your browser may ask you to allow multiple downloads.
