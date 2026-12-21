# Changelog

All notable changes to Fathead UI are documented in this file.

## [0.7.0] - 2026-12-21

### Added
- **Cyberdog Obsidian & Gold Theme (`themes/cyberdog.css` / `dist/themes/cyberdog.min.css`):** Official WCAG 2.1 AA light & dark brand preset (`#0D1012` / `#161B1D` / `#9A6A0F` / `#D7B578` / `#F4EEE3`), exported via `fathead-ui/themes/cyberdog.css`, plus live Theme Preset & Export CSS button in the showcase popover.
- **Security & Compliance Primitives (within the `10.50 KB` gzipped budget):**
  - Compact density preset (`.fh-ui-compact`) for 380px browser extension popups and high-density tables
  - KPI stat delta chips (`.fh-ui-stat-delta.up` / `.down`)
  - Semantic & pulsing status dots (`.fh-ui-dot` / `.fh-ui-dot.live`)
  - Horizontal snap-scroll Kanban board columns (`.fh-ui-board`, `.fh-ui-board-col`, `.fh-ui-board-head`)
  - Responsive split toolbar / action bar (`.fh-ui-toolbar`, `.fh-ui-toolbar-group`)
  - Monochrome-safe `@media print` layer (`.fh-ui-no-print`, zero glass blur/shadows, `break-inside: avoid`)
- Automated headless Chrome WCAG 2.1 AA contrast verification for `themes/cyberdog.css` in both light and dark themes.

## [0.6.1] - 2026-12-21

### Changed
- Rebuilt the showcase site (`index.html`, `components.html`, `documentation.html`, `demo/site.css`) with alternating Midnight Stage and Light Gallery full-bleed sections, tactile pill controls, fluid mobile-to-4K scaling, full-viewport snapscroll with an auto-hiding section HUD, and a navbar Theme Brush switcher.
- Fixed `.hero-grid` track overflow on narrow desktop viewports (`minmax(0, ...)`).
- Upgraded CI and pre-commit hooks to `daveymason/the-patroller@v0.2.2`.

## [0.6.0] - 2026-12-21

### Changed
- Refreshed cognitive-friendly light/dark surfaces, spacing hierarchy, and interactive component showcase with live theme customization.
- Fixed zero-JS CSS tab showcase classes and scoped accordion accessibility tests cleanly.

## [0.5.1] - 2026-12-20

### Fixed
- Fixed CSS specificity on `.fh-ui-badge-high` using `--_fg` custom properties so light and dark badge contrast stays WCAG 2.1 AA compliant.

## [0.5.0] - 2026-12-20

### Changed
- Upgraded default Blue (`#0070F3`) and Orange (`#FF8A00`) palette, semantic status tones, and `12px` interactive curves while passing all 19 WCAG 2.1 AA contrast checks.

## [0.4.0] - 2026-12-20

### Added
- Zero-dependency `fathead-ui-mcp` stdio server (`mcp/server.mjs`) for component lookup, live token inspection, and HTML contract validation.
- Automated headless Chrome WCAG 2.1 AA contrast, bundle budget (`<= 10.50 KB` gzipped), and MCP integration test suite (`scripts/test.mjs`).

## [0.3.0] - 2026-12-20

### Added
- Modular `@layer`-ordered CSS architecture (`src/`), `color-mix(in oklab, ...)` live theming, zero-JS interactive components (tabs, drawers, dialogs, accordions, popovers, banners), optional marketing add-on, and SHA-384 SRI manifest generation.
