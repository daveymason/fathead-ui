# FatheadUI (v0.2.0)

A minimalist, **CSS-first** design kit with golden-ratio spacing (`φ = 1.618`), calibrated light/dark themes, grounded surfaces with localized hover feedback, and **zero JavaScript or icon-font requirements**.

- **Tiny footprint:** **6.4 KB gzipped** (`dist/fathead-ui.min.css`, down from 115.5 KB raw in v0.1)
- **Zero build dependencies:** Modular `@layer`-ordered partials in `src/` bundled with Node (`npm run build`)
- **Pinned versioning & SRI:** SemVer `package.json` with subpath exports + generated `dist/sri.json` SHA-384 hashes

---

## Quickstart

### Pinned Version via jsDelivr (Recommended for CDN)
```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/gh/daveymason/fathead-ui@v0.2.0/dist/fathead-ui.min.css"
/>
```

### GitHub Pages (Latest)
```html
<link rel="stylesheet" href="https://daveymason.github.io/fathead-ui/fathead-ui.css" />
```

### Self-Hosted / Subpath Imports (`package.json` exports)
- Full minified kit: `fathead-ui` (`dist/fathead-ui.min.css`)
- Full readable kit: `fathead-ui/full` (`dist/fathead-ui.css`)
- Cherry-pick partials: `fathead-ui/tokens.css`, `fathead-ui/forms.css`, `fathead-ui/tables.css`, `fathead-ui/interactive.css`, etc.

### Usage
```html
<body class="fh-ui" data-theme="light">
  <!-- data-theme="light" | "dark" | omit to follow OS prefers-color-scheme -->
</body>
```

---

## Architecture & Building

```text
src/
├── index.css           # @layer reset, tokens, base, layout, components, utilities
├── tokens.css          # Theme tokens, φ scale, calibrated elevation shadows
├── base.css            # Targeted resets, typography, .fh-ui-prose, focus-visible
├── layout.css          # Container, grid, two-columns, dividers, footer
├── surfaces.css        # Grounded .fh-ui-card, .fh-ui-card-interactive, .fh-ui-stat, .fh-ui-info-card
├── buttons-badges.css  # Buttons (+ -sm), semantic badges, tooltips
├── forms.css           # Inputs (+ -sm), selects, switches, ranges, .fh-ui-dropzone
├── feedback.css        # Unified alerts (with subtle hover), spinners, toasts, progress bars
├── navigation.css      # Navbar, nav bars, breadcrumbs, pagination
├── tables.css          # WCAG AA tables (+ hover, striped, compact, bordered)
├── interactive.css     # Unified JS + CSS-only Tabs, Accordions (pure CSS chevron), Dropdowns, Dialogs
└── utilities.css       # .fh-ui-flat (zero blur), opt-in [data-animate], keyframes
demo/demo.css           # Demo-site-only styles (never shipped in dist/)
scripts/build.mjs       # Zero-dependency bundler, minifier & SHA-384 SRI manifest generator
```

```bash
npm run build   # Builds dist/fathead-ui.css, dist/fathead-ui.min.css, dist/sri.json & root fathead-ui.css
npm run check   # Verifies dist artifacts match src/
```

---

📦 Repository: https://github.com/daveymason/fathead-ui
