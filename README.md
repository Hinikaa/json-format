<div align="center">

<img src="logo.png" alt="json-format logo" width="110">

<h1>json-format</h1>

<p>An offline, zero-dependency JSON formatter, path query engine, and interactive tree inspector in a single HTML file.</p>

<p>
  <a href="https://github.com/Hinikaa/json-format/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Hinikaa/json-format/ci.yml?branch=main&style=flat-square&color=7aa2f7" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-7aa2f7?style=flat-square" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/HTML%20%7C%20JS-Zero%20Deps-9ece6a?style=flat-square" alt="HTML | JS Zero Deps">
  <a href="https://hinikaa.github.io/json-format/"><img src="https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-bb9af7?style=flat-square" alt="Live Demo"></a>
</p>

![json-format screenshot](demo.png)

</div>

## What is json-format?

`json-format` is a self-contained browser utility for validating, formatting, sorting, querying, and inspecting JSON locally without sending payloads over the network. Everything—styles, parser diagnostics, path engine, and interactive tree UI—lives inside a single `index.html` file with no build step and no external scripts.

## Install

No package manager or build step is required.

```bash
git clone https://github.com/Hinikaa/json-format.git
cd json-format
```

Open `index.html` directly in any modern browser, or serve it locally:

```bash
python3 -m http.server 8080
```

To run the automated test suite (Node.js 20+):

```bash
node test.js
```

## Quick tour

1. **Launch & inspect** — Open `index.html` to start with a pre-populated sample document, live byte/depth statistics, and an expandable tree view.
2. **Format, minify, or sort** — Switch indentation (`2 spaces`, `4 spaces`, or `Tab`), click **Format** (`Ctrl/Cmd + Enter`), **Minify**, or **Sort Keys A–Z** to recursively alphabetize object keys.
3. **Query with JSONPath** — Type paths like `$.user.roles[0]`, `user.name`, `items[-1].id`, or `$.endpoints[*].method` into the filter bar to isolate matching subtrees.
4. **Click to copy paths** — Click any node or key in the tree view to copy its exact JSONPath (e.g. `$.user.preferences.theme`) to your clipboard with toast confirmation.
5. **Pinpoint errors** — Paste invalid JSON or drop a `.json` file anywhere on the page to see exact `line:column` diagnostics, a caret code snippet, and a **Jump to error** button.

## Features & reference

| Capability | Details |
| --- | --- |
| **Formatting** | Pretty-print with `2 spaces`, `4 spaces`, or `Tab (\t)`, or one-click **Minify** |
| **Recursive Key Sort** | Deep alphabetical object key sorting (`Sort Keys A–Z`) while preserving array order |
| **JSONPath Filter** | Supports `$`-prefixed and bare dot paths (`user.name`), indices (`[0]`, `[-1]`), quoted keys (`['a.b']`), and wildcards (`[*]`) |
| **Interactive Tree** | Native `<details>`/`<summary>` nodes with `OBJ`/`ARR`/`STR`/`NUM`/`BOOL`/`NULL` badges, item counts, Expand/Collapse All, and click-to-copy path |
| **Error Diagnostics** | Strict RFC 8259 diagnostic scanner computing exact `line:column` positions, highlighted gutter lines, and caret context snippets |
| **Document Stats** | Real-time UTF-8 raw bytes, minified bytes, size savings %, total keys, max nesting depth, and node counts |
| **File & Clipboard UX** | Full-window `.json` drag-and-drop, file picker, clipboard copy with toast notifications, and dark/light theme toggle |

## What json-format doesn't do

- **No network requests or telemetry** — It will never upload, cache remotely, or call an external API.
- **No non-standard JSON extensions** — Comments, trailing commas, and unquoted keys (JSON5/JSONC) are flagged as RFC 8259 syntax errors rather than silently accepted.
- **No schema authoring or streaming multi-GB files** — Designed for fast interactive inspection in browser memory.

## How it compares

| Tool | Offline single-file | Zero CDN / build | Exact `line:col` snippet | Deep key sort | JSONPath filter |
| --- | --- | --- | --- | --- | --- |
| **json-format** | Yes (`index.html`) | Yes | Yes | Yes | Yes |
| Hosted web formatters | No | No | Varies | Rare | Rare |
| Browser DevTools console | Partial | Yes | No | No | Manual JS |
| `jq` CLI | Local binary | N/A | Basic | `--sort-keys` | Native |

## Under the hood

- **Core engine (`#json-core`)**: Pure, DOM-free JavaScript embedded in `index.html` handling formatting, recursive key sorting, RFC 8259 error localization, UTF-8 byte/tree stats, JSONPath tokenization/evaluation, and HTML-escaped tree rendering.
- **UI layer (`#json-ui`)**: Connects the synced line-number gutter, drag-and-drop file reader, theme persistence (`localStorage`), path breadcrumb bar, and toast feedback.
- **Verification (`test.js`)**: Executes the exact `#json-core` script extracted from `index.html` inside Node's `vm` sandbox and verifies formatting, sorting, querying, stats, XSS escaping, and error `line:column` accuracy.

## License

MIT — see [LICENSE](LICENSE).
