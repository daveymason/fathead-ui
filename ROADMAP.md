# Roadmap

Planned improvements for upcoming Fathead UI releases:

## Next (`v0.7.x`)
- **Theme Export in Showcase:** Allow users who customize `--fh-primary` and `--fh-accent` with the navbar Theme Brush to copy a ready-to-paste `:root` CSS override block.
- **Additional Zero-JS Patterns:** Add CSS-only combobox/datalist styling helpers and responsive data-card table fallbacks while staying strictly under the `10.50 KB` gzipped core budget.
- **npm Package Publish:** Publish `fathead-ui` (CSS + `fathead-ui-mcp` binary) directly to npm for one-command `npm install fathead-ui` and `npx fathead-ui-mcp`.

## Later (`v0.8.x`)
- **Framework Copy Tabs:** Add optional copyable snippets for plain HTML, Rails ERB, and HTMX in `components.html` (generated at build time with zero runtime JS overhead).
- **Automated Visual Regression Checks:** Capture and diff desktop/mobile/4K showcase renders in CI alongside the existing 19-point WCAG 2.1 AA suite.
