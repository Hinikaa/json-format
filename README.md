# json-format

[Live demo](https://hinikaa.github.io/json-format/)

Offline JSON validator/formatter with a collapsible tree view.

## Overview

One HTML file, no network calls. Paste JSON, get a live-updating
collapsible tree (native `<details>`/`<summary>` disclosure widgets, no
hand-rolled toggle JavaScript needed), plus format and minify buttons.
Invalid JSON shows the parser's own error message, including line/column
when the browser's `JSON.parse` provides one.

## Usage

Open `index.html` in a browser, or serve it: `python3 -m http.server`.

## Notes

- Tree keys/values are HTML-escaped before rendering, so a key or string
  value containing `<`/`>` can't break the page.
- No build step, no dependencies, no CDN scripts.

## License

MIT, see `LICENSE`.
