# imgur-downloader

Paste or drop an Imgur link, preview the images, and download the ones you pick as a ZIP.

**Demo:** https://kartikanand.github.io/imgur-downloader/

Direct image links (`i.imgur.com/…`) work straight away. Albums and page links need your own [Imgur client ID](https://api.imgur.com/oauth2/addclient), which is kept in memory only.

Plain HTML, CSS and JavaScript modules, with no dependencies and no build step.

## Run locally

```sh
python3 -m http.server
```

Then open http://localhost:8000.

## Test

```sh
node --test
```
