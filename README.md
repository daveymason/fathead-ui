# Fathead UI (v<!-- fh:version -->0.7.0<!-- /fh:version -->)

Drop in one tiny stylesheet to get accessible buttons, forms, tables, tabs, drawers, dialogs, and live color themes with zero JavaScript required.

**Standards & stack:** **<!-- fh:core-gzip -->10.49 KB<!-- /fh:core-gzip --> gzipped** core (`dist/fathead-ui.min.css`), optional **<!-- fh:marketing-gzip -->0.92 KB<!-- /fh:marketing-gzip --> gzipped** marketing add-on (`fathead-ui/marketing.css`), golden-ratio spacing (`φ = 1.618`), live `color-mix(in oklab, ...)` themes (Blue & Orange default), fluid mobile-to-4K scaling, native CSS `@layer` and `@container` queries, verified 19-point WCAG 2.1 AA contrast in light and dark modes, strict-CSP safe, SHA-384 SRI (<!-- fh:core-sri -->`sha384-6/EigvDCCuRtc9eX9jtIdBdDWlyq7P5qaPYFgBAwaWIPFCdeuzDqNqHkbphChqcn`<!-- /fh:core-sri -->), and a bundled zero-dependency MCP server (`fathead-ui-mcp`).

**Live demo & component showcase:** https://daveymason.github.io/fathead-ui/

---

## Quickstart

### Pinned Version via jsDelivr + SHA-384 SRI (Recommended for CDN)
<!-- fh:cdn-snippet:start -->
```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/gh/daveymason/fathead-ui@v0.7.0/dist/fathead-ui.min.css"
  integrity="sha384-6/EigvDCCuRtc9eX9jtIdBdDWlyq7P5qaPYFgBAwaWIPFCdeuzDqNqHkbphChqcn"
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
- Cyberdog Obsidian & Gold theme: `fathead-ui/themes/cyberdog.css` (`dist/themes/cyberdog.min.css`)
- Optional marketing add-on: `fathead-ui/marketing.css` (`dist/marketing.min.css` for Hero, Features, Pricing, and Testimonials)
- Cherry-pick partials: `fathead-ui/tokens.css`, `fathead-ui/forms.css`, `fathead-ui/tables.css`, `fathead-ui/interactive.css`, and more

### Usage
```html
<body class="fh-ui" data-theme="light">
  <!-- data-theme="light" | "dark" | omit to follow OS prefers-color-scheme -->
</body>
```

---

## AI-Agent MCP Server (`fathead-ui-mcp`)

Fathead UI ships a zero-dependency Node 22 stdio JSON-RPC 2.0 MCP server (`mcp/server.mjs`) so coding agents generate valid, strict-CSP, zero-JS Fathead UI markup on the first try.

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
- `list_components(category?)`: Returns all Fathead UI components with category, CSS classes, zero-JS status, and summary.
- `get_component(name)`: Returns exact HTML markup contracts (including sibling-order requirements for zero-JS tabs, drawers, dialogs, banners, dropdowns, and accordions), modifiers, and accessibility notes.
- `get_tokens()`: Parses `src/tokens.css` live and returns all `--fh-*` design tokens plus `color-mix(in oklab, ...)` theming guidance.
- `validate_html(html)`: Extracts valid `.fh-ui-*` classes dynamically from `dist/fathead-ui.css` and `dist/marketing.css`, flags unknown classes with suggestions, verifies zero-JS sibling-order contracts, checks strict-CSP inline `style=` issues, and catches common ARIA omissions.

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
mcp/server.mjs          # Zero-dependency stdio MCP server (fathead-ui-mcp)
components.html         # Interactive component showcase with live theme brush & copyable HTML
demo/site.css           # Minimal showcase layout helpers (never shipped in dist/)
scripts/build.mjs       # Zero-dependency bundler, minifier, SRI manifest & doc auto-syncer
scripts/test.mjs        # Static CSS, budget, headless Chrome WCAG AA/A11y & MCP integration tests
```

```bash
npm run build   # Builds dist/fathead-ui(.min).css, dist/marketing(.min).css, dist/sri.json & syncs docs
npm run check   # Verifies dist artifacts and doc metadata/SRI match src/
npm test        # Runs static + budget + live Chrome WCAG AA/A11y + fathead-ui-mcp tests
```

See [CHANGELOG.md](CHANGELOG.md), [ROADMAP.md](ROADMAP.md), and [SECURITY.md](SECURITY.md) for release history, planned work, and security policy.
