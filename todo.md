# FatheadUI v0.2 — Audit, Architecture, Packaging & Implementation To-Do

> **Updated:** 2026-12-20 | **Branch:** `v0.2` | **Audited against real production use in `ruby-dog`**
> **Before v0.2:** `115.5 KB` raw (4,725 lines across 3 files), `40` `backdrop-filter` rules, `20` `transition: all` rules, `7` duplicate selectors, hidden Font Awesome dependency, broken `components.js` 404.
> **After v0.2 (`dist/fathead-ui.min.css`):** **`53.2 KB` minified (`8.90 KB` gzipped)**, **`5` `backdrop-filter` rules**, **`0` `transition: all`**, **`0` duplicate selectors**, **`0` external icon/JS deps**, SHA-384 SRI hashes in `dist/sri.json`, **100% verified live in headless Chrome**.

---

## 1. Hover & Elevation UX Redesign — Completed ✅

- [x] **Calm, grounded container cards (`.fh-ui-card` & `.fh-ui-dialog-content`)** — Replaced heavy dark-mode `rgba(0,0,0,0.5)` shadow and `-5px` panel jump with subtle theme-aware `--fh-shadow-card`; opt-in `.fh-ui-card-interactive` / `a.fh-ui-card` for clickable cards.
- [x] **Crisp, subtle hover feedback on internal & interactive elements** — Unified `.fh-ui-alert` (+ `-success`/`-info`/`-warning`/`-error` semantic border & shadow tints on hover), `.fh-ui-stat`, `.fh-ui-info-card`, `.fh-ui-tab-item`, `.fh-ui-css-tab-label`, `.fh-ui-table-hover tbody tr`, `.fh-ui-badge`, `.fh-ui-button` (with `:active { scale: 0.98 }`), and `details.fh-ui-card > summary`.

---

## 2. Modular Code Architecture & Bloat Reduction — Completed ✅

- [x] **Split monolith into 11 `@layer`-ordered partials in `src/`** (`reset, tokens, base, layout, components, utilities`).
- [x] **Extracted 1,551 lines (36 KB) of demo-only CSS into `demo/demo.css`**.
- [x] **Merged CSS-only tabs, accordions & dropdowns into `src/interactive.css`** (removed `tabs-accordian-dropdown.css` + `hero-cta.css` + empty `postcss.config.js`).
- [x] **Removed hidden Font Awesome 6 dependency** — pure CSS accordion chevron.
- [x] **Eliminated duplicate selectors & cut `backdrop-filter` from 40 → 4** (+ `.fh-ui-flat` opt-out utility).
- [x] **Modern CSS hygiene** — replaced global `*` margin/padding reset with targeted resets + `.fh-ui-prose`, zero `transition: all`, opt-in `[data-animate]` inside `@media (prefers-reduced-motion: no-preference)`, WCAG AA light-theme table/text contrast, proper `color-scheme`.

---

## 3. Packaging, Versioning & Distribution — Completed ✅

- [x] **Zero-dependency build pipeline (`scripts/build.mjs`)** — outputs `dist/fathead-ui.css`, `dist/fathead-ui.min.css`, `dist/sri.json` (SHA-384 hashes + sizes), and syncs root `fathead-ui.css` for GitHub Pages backward compatibility.
- [x] **SemVer `package.json` (`v0.2.0`) with subpath exports** (`fathead-ui`, `fathead-ui/full`, `fathead-ui/forms.css`, etc.) ready for `git tag v0.2.0` (jsDelivr pinned CDN) and `npm publish`.

---

## 4. Dashboard Components & Demo Cleanup — Completed ✅

- [x] **Shipped Bootstrap-replacement Tier-1 components natively:** Off-canvas drawer (`.fh-ui-drawer` checkbox + native `[popover]`), list group (`.fh-ui-list-group`), filter chips (`.fh-ui-chip`), segmented control (`.fh-ui-segmented`), button group (`.fh-ui-button-group`), skeleton loaders (`.fh-ui-skeleton`), avatars & avatar stack (`.fh-ui-avatar*`), key-value description list (`.fh-ui-dl`), keycaps & code blocks (`.fh-ui-kbd`, `.fh-ui-code-block`), native exclusive `<details name>` accordion, `:user-invalid` zero-JS form validation, and `color-mix(in oklab, ...)` dynamic theming (`demo/v02-showcase.html` verified in Chrome).
- [x] **Shipped dashboard essentials natively:** `.fh-ui-button-sm`, `.fh-ui-input-sm`, `.fh-ui-select-sm`, semantic severity badges (`.fh-ui-badge-critical/-high/-medium/-low`), `.fh-ui-stat` KPI tiles, `.fh-ui-dropzone`, `.fh-ui-empty`, `.fh-ui-callout`, `.fh-ui-code`, `.fh-ui-disclosure`, native `dialog.fh-ui-dialog`, and zero-JS horizontal tabs (1–6 tabs via `:has()`).
- [x] **Restored 100% of demo & documented classes:** Zero missing `.fh-ui-*` classes across `index.html`, `components.html`, `documentation.html`, and `ruby-dog`.
- [x] **Compressed oversized assets:** `logo.png` (1.25 MB → 34 KB) and `favicon.ico` (1.25 MB → 15 KB, proper 16/32/48px multi-size ICO).
- [x] **A11y & Theme Polish:** Added `<meta name="color-scheme" content="light dark">`, adaptive `scrollbar-color`, and `@media (forced-colors: active)` border safeguards; updated `available-html-elements.md`.
- [x] **Cleaned demo pages:** Removed broken `<script src="./components.js">` 404 from `documentation.html`, deleted dead ~170-line inline AI chat prompt from `index.html`, updated HTML `<link>` tags to `./fathead-ui.css` + `./demo/demo.css`.

---

## 5. Remaining Follow-Ups for v0.3

- [ ] **Adopt Popover API + Anchor Positioning** for dropdowns & tooltips (with progressive fallback per Modern Web Guidance).
- [ ] **Add visual regression & axe-core contrast CI checks** across `index.html`, `components.html`, and `documentation.html` in both light and dark themes.
- [ ] **Publish tag `v0.2.0` & npm package** once visual review of demo pages looks good.
