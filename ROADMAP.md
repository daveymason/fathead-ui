# Fathead UI — Roadmap

Planned improvements for **Fathead UI** (`v0.7.0`), the zero-JS CSS-first design system powering the [cyberdog.ie](https://cyberdog.ie) web suite.

## Shipped in `v0.7.0` — Cyberdog Suite Parity & Stop-Gap Components
- [x] **Official Brand Theme Layer (`themes/cyberdog.css`):** Opt-in Obsidian & Gold preset (`#0D1012` / `#161B1D` / `#9A6A0F` / `#D7B578` / `#F4EEE3`, WCAG 2.1 AA verified light & dark) plus live Theme Preset & Export CSS button in the showcase.
- [x] **Security & Compliance Stop-Gap Primitives (within the `10.50 KB` gzip budget):** `.fh-ui-compact`, `.fh-ui-stat-delta.up/.down`, `.fh-ui-dot` / `.live`, `.fh-ui-board` / `.fh-ui-board-col`, `.fh-ui-toolbar`, and `@media print`.
- [ ] **npm Package Publish:** Run `npm login && npm publish --provenance` (package exports and `fathead-ui-mcp` bin are configured and verified).

## Next (`v0.7.x` — Zero-JS Interaction Patterns)
- **Zero-JS Combobox & Filter Bar Helpers:** Native `<datalist>` + `.fh-ui-chip` filter bar patterns for multi-ecosystem vulnerability and finding tables.
- **Responsive Data-Card Table Fallback:** Container-query stacked card layout for wide tables on mobile viewports.
- **Framework Copy Tabs:** Build-time generated copy snippets for plain HTML, Rails ERB (**The Guardian**), Django/HTMX (**The Scout** / **The Kennel**), and Chrome Extension popups (**The Pound**).

## Later (`v0.8.x` — Governance & Visual QA)
- **Automated Visual Regression CI:** Headless Playwright screenshot diffing across desktop, mobile, and 4K viewports in light, dark, and Cyberdog themes.
- **Design Token JSON Export (`tokens.json`):** W3C Design Tokens format export so non-web native apps (**The Leash** Android/Wear OS XML & Compose) stay palette-synchronized automatically from one source of truth.
