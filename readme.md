# Fathead UI (v<!-- fh:version -->0.6.1<!-- /fh:version -->)

A minimalist, **CSS-first** UI kit shaped by cognitive design principles and the golden ratio (`φ = 1.618`), with live `color-mix(in oklab, ...)` themes (defaulting to Fathead Blue & Orange), fluid scaling from mobile to 4K, verified WCAG 2.1 AA contrast, `@container` queries, native `@layer` scoping, an MCP server (`fathead-ui-mcp`), and **zero JavaScript or icon-font requirements**.

- **Small footprint:** **<!-- fh:core-gzip -->10.50 KB<!-- /fh:core-gzip --> gzipped** (`dist/fathead-ui.min.css`) + optional **<!-- fh:marketing-gzip -->0.95 KB<!-- /fh:marketing-gzip --> gzipped** marketing add-on (`fathead-ui/marketing.css`)
- **Zero build dependencies:** Modular `@layer`-ordered partials in `src/` bundled with Node (`npm run build`) and verified via headless Chrome WCAG AA & A11y tests (`npm test`)
- **Components Showcase:** Open `components.html` for live demos, copyable HTML snippets, and the navbar color theme brush
- **MCP Server:** Zero-dependency `fathead-ui-mcp` stdio server exposing exact component contracts, live `--fh-*` tokens, and HTML validation
- **Pinned versioning & SRI:** SemVer `package.json` with subpath exports + generated `dist/sri.json` SHA-384 hashes (<!-- fh:core-sri -->`sha384-kYui/srW2UB1aBFJsdDSAWcDajnxGU0pdQwzhkFfzo9klN9Jgw7aF+xy+dtiitHv`<!-- /fh:core-sri -->)

---

## Quickstart

### Pinned Version via jsDelivr + SHA-384 SRI (Recommended for CDN)
<!-- fh:cdn-snippet:start -->
```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/gh/daveymason/fathead-ui@v0.6.1/dist/fathead-ui.min.css"
  integrity="sha384-kYui/srW2UB1aBFJsdDSAWcDajnxGU0pdQwzhkFfzo9klN9Jgw7aF+xy+dtiitHv"
  crossorigin="anonymous"
/>
```
<!-- fh:cdn-snippet:end -->

### GitHub Pages (Latest)
```html
<link rel="stylesheet" href="https://daveymason.github.io/fathead-ui/dist/fathead-ui.min.css" />
```

### Self-Hosted / Subpath Imports (`package.json` exports)
- Full minified kit: `fathead-ui` (`dist/fathead-ui.min.css`)
- Full readable kit: `fathead-ui/full` (`dist/fathead-ui.css`)
- Optional marketing add-on: `fathead-ui/marketing.css` (`dist/marketing.min.css` — Hero, Features, Pricing, Testimonials)
- Cherry-pick partials: `fathead-ui/tokens.css`, `fathead-ui/forms.css`, `fathead-ui/tables.css`, `fathead-ui/interactive.css`, etc.

### Usage
```html
<body class="fh-ui" data-theme="light">
  <!-- data-theme="light" | "dark" | omit to follow OS prefers-color-scheme -->
</body>
```

---

## AI-Agent MCP Server (`fathead-ui-mcp`)

FatheadUI ships a zero-dependency Node 22 stdio JSON-RPC 2.0 MCP server (`mcp/server.mjs`) so coding agents (Antigravity, Claude Code, Cursor, Codex, etc.) generate valid, strict-CSP, zero-JS FatheadUI markup on the first try.

### Run Locally or via `npx`
```bash
npx fathead-ui-mcp
# or directly from a local clone:
node mcp/server.mjs
```

### MCP Client Configuration Example
```json
{
  "mcpServers": {
    "fathead-ui": {
      "command": "npx",
      "args": ["-y", "fathead-ui-mcp"]
    }
  }
}
```

### Exposed Read-Only Tools
- `list_components(category?)` — Returns all FatheadUI components with category, CSS classes, zero-JS status, and summary.
- `get_component(name)` — Returns exact HTML contract (including sibling-order requirements for zero-JS tabs, drawers, dialogs, banners, dropdowns, and accordions), modifiers, and accessibility notes.
- `get_tokens()` — Parses `src/tokens.css` live and returns all `--fh-*` design tokens plus `color-mix(in oklab, ...)` theming guidance.
- `validate_html(html)` — Extracts valid `.fh-ui-*` classes dynamically from `dist/fathead-ui.css` + `dist/marketing.css`, flags unknown classes with suggestions, verifies zero-JS sibling-order contracts, flags inline `style=` strict-CSP issues, and checks basic ARIA/accessibility omissions.

---

## Architecture & Building

```text
src/
├── index.css           # @layer reset, tokens, base, layout, components, utilities
├── tokens.css          # WCAG AA theme tokens, φ scale, color-mix foreground text tokens
├── base.css            # Targeted resets, typography, .fh-ui-prose, focus-visible
├── layout.css          # Container, grid, split, two-columns, dividers, footer
├── surfaces.css        # Grounded .fh-ui-card, .fh-ui-stat, timeline, stepper, list-group
├── buttons-badges.css  # WCAG AA buttons (+ -sm), chips, segmented, semantic badges, tooltips
├── forms.css           # Inputs (+ -sm), :user-invalid validation, switches, ranges, dropzone
├── feedback.css        # color-mix alerts, dismissible banner, native <meter>, toasts, progress
├── navigation.css      # Responsive navbar, nav bars, breadcrumbs, pagination
├── tables.css          # WCAG AA tables (+ hover, striped, compact, bordered)
├── interactive.css     # Zero-JS Tabs, <details name> Accordions, Drawers, Popovers, Dialogs
├── utilities.css       # .fh-ui-flat (zero blur), flex/semantic text helpers, opt-in [data-animate]
└── marketing.css       # Optional add-on (Hero, Feature Grid, Pricing Cards, Testimonials)
mcp/server.mjs          # Zero-dependency stdio MCP server (`fathead-ui-mcp`)
components.html         # Interactive component showcase with live --fh-primary picker & SRI generator
demo/site.css           # Minimal site-layout helpers (never shipped in dist/)
scripts/build.mjs       # Zero-dependency bundler, minifier, SRI manifest & doc auto-syncer
scripts/test.mjs        # Static CSS, budget, headless Chrome WCAG AA/A11y & MCP integration tests
```

```bash
npm run build   # Builds dist/fathead-ui(.min).css, dist/marketing(.min).css, dist/sri.json & syncs docs
npm run check   # Verifies dist artifacts and doc metadata/SRI match src/
npm test        # Runs static + budget + live Chrome WCAG AA/A11y + fathead-ui-mcp tests
```

---

📦 Repository: https://github.com/daveymason/fathead-ui
