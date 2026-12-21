# Changelog

All notable changes to Fathead UI are documented in this file.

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
