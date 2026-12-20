# Available HTML Elements in FatheadUI (v<!-- fh:version -->0.4.0<!-- /fh:version -->)

`dist/fathead-ui.min.css` (**<!-- fh:core-gzip -->10.27 KB<!-- /fh:core-gzip -->** gzipped, SRI: <!-- fh:core-sri -->`sha384-aLPiz5PuD5BtdUd44XV6veVoFMfl5pE+5O3zyIgwKQ+gozhL48nF6Y4TGmbs4lIS`<!-- /fh:core-sri -->) + optional `dist/marketing.min.css` (**<!-- fh:marketing-gzip -->0.92 KB<!-- /fh:marketing-gzip -->** gzipped)

## Layout & Structure
- `.fh-ui-container` / `.fh-ui-container-wide` — Centered page container (`960px` / `1400px`, `@container` enabled)
- `.fh-ui-split` — Responsive 2-column workspace grid (editor / preview) with `@container` + mobile stacking
- `.fh-ui-grid` — Responsive auto-fit grid
- `.fh-ui-two-columns` / `.fh-ui-column-content` — Two-column flex layout
- `.fh-ui-sidebar` — Sidebar container
- `.fh-ui-header` / `.fh-ui-footer` — Page header & footer
- `.fh-ui-divider` / `.fh-ui-divider-text` / `.fh-ui-section-divider` / `.fh-ui-wave-divider`

## Surfaces & Cards
- `.fh-ui-card` — Grounded container card (calm elevation, no hover-jump)
- `.fh-ui-card-interactive` (or `a.fh-ui-card`) — Opt-in interactive card with subtle `-2px` hover lift
- `.fh-ui-info-card` (`.primary`, `.accent`, `.secondary`, `.tertiary`, `.quaternary`, `.quinary`, `.with-icon`, `-icon`, `-content`, `-title`, `-text`)
- `.fh-ui-callout` (`.secondary`, `.success`, `.warning`, `.error`) — Left-accented callout block with localized hover
- `.fh-ui-stat-grid` / `.fh-ui-stat` / `.fh-ui-stat-value` / `.fh-ui-stat-label` — Dashboard KPI metric tiles (container-query adaptive)
- `.fh-ui-timeline` / `.fh-ui-timeline-item` / `.fh-ui-timeline-dot` (`.success`, `.warning`, `.error`) / `.fh-ui-timeline-time` — Vertical audit & changelog timeline
- `.fh-ui-stepper` / `.fh-ui-step` (`.done`, `.current`) — Numbered multi-step workflow stepper
- `.fh-ui-list-group` / `.fh-ui-list-item` (`.active`, `.fh-ui-list-item-action`) — Stacked list rows & settings menus
- `.fh-ui-avatar` (`.fh-ui-avatar-sm`, `.fh-ui-avatar-lg`, `.fh-ui-avatar-status`, `.fh-ui-avatar-group`) — Circular avatars & stacks
- `.fh-ui-skeleton` (`.fh-ui-skeleton-text`, `.fh-ui-skeleton-circle`, `.fh-ui-skeleton-card`) — Reduced-motion safe shimmer loaders
- `.fh-ui-empty` — Centered empty state
- `.fh-ui-glass` — Explicit glassmorphic surface (with `backdrop-filter`)

## Typography, Code & Description Lists
- `.fh-ui-main-title`, `.fh-ui-subtitle`, `.fh-ui-description`, `.fh-ui-section-title`
- `.fh-ui-code` — Inline monospace code pill
- `.fh-ui-kbd` (or `<kbd>`) — Keyboard shortcut keycap
- `.fh-ui-code-block` / `.fh-ui-code-block-header` — Styled `<pre>` block with optional header
- `.fh-ui-dl` — Responsive key-value `<dl>` table
- `.fh-ui-prose` — Clean spacing for rendered markdown / rich content

## Buttons, Chips, Badges & Tooltips
- `.fh-ui-button` (`.fh-ui-button-sm`, `.secondary`, `.accent`, `.success`, `.error`, `.ghost`)
- `.fh-ui-button-group` — Joined button bar
- `.fh-ui-segmented` — Zero-JS radio segmented control (`:has(> input:checked)`)
- `.fh-ui-chip` — Zero-JS interactive filter chip (`:has(> input:checked)`)
- `.fh-ui-badge` (`.primary`, `.secondary`, `.accent`, `.success`, `.warning`, `.error`, `.fh-ui-badge-critical`, `.fh-ui-badge-high`, `.fh-ui-badge-medium`, `.fh-ui-badge-low`)
- `.fh-ui-tooltip` (use `data-tooltip="..."`)

## Tables
- `.fh-ui-table-responsive` / `.fh-ui-table`
- Modifiers: `.fh-ui-table-hover`, `.fh-ui-table-striped`, `.fh-ui-table-compact`, `.fh-ui-table-bordered`

## Forms
- `.fh-ui-form-group`, `.fh-ui-form-label`, `.fh-ui-form-help` (`.valid`, `.error`), `.fh-ui-form-floating`
- `.fh-ui-input` (`.fh-ui-form-input`), `.fh-ui-textarea` (`.fh-ui-textarea-code`), `.fh-ui-select`, `.fh-ui-input-sm`, `.fh-ui-select-sm`
- `.fh-ui-input-group`, `.fh-ui-input-combo`, `.fh-ui-input-combo-text`, `.fh-ui-input-icon` (`-left`, `-right`, `.fh-ui-input-with-icon-left`, `-right`)
- `.fh-ui-checkbox` / `.fh-ui-checkbox-group` / `.fh-ui-checkbox-mark`
- `.fh-ui-radio` / `.fh-ui-radio-group` / `.fh-ui-radio-mark`
- `.fh-ui-switch` / `.fh-ui-switch-input` / `.fh-ui-switch-slider`
- `.fh-ui-range-container` / `.fh-ui-range` / `.fh-ui-range-value`
- `.fh-ui-dropzone` (`.fh-ui-dropzone-sm`, `.is-dragover`)

## Interactive Components (Zero-JS Supported)
- **Horizontal Zero-JS Tabs (1–6 tabs):** `.fh-ui-tabs` containing `.fh-ui-css-tab-input` radios + `.fh-ui-tabs-nav` (`.fh-ui-tab-item`) + `.fh-ui-tabs-content` (`.fh-ui-tab-pane`)
- **Interleaved CSS-Only Tabs:** `.fh-ui-css-tabs`, `.fh-ui-css-tab-input`, `.fh-ui-css-tab-label`, `.fh-ui-css-tab-content`
- **Accordion (Native `<details name>` + CSS-Only):** `.fh-ui-accordion > details` (supports exclusive `name="..."` & smooth `::details-content` animation), plus `.fh-ui-css-accordion`
- **Off-Canvas Drawer:** `.fh-ui-drawer-checkbox` + `.fh-ui-drawer` (`.fh-ui-drawer-right`) + `.fh-ui-drawer-panel`, OR native `<aside popover class="fh-ui-drawer-panel">`
- **Dropdowns & Native Disclosures:** `.fh-ui-css-dropdown` / `.fh-ui-dropdown` (`-checkbox`, `-toggle`, `-menu`, `-item`, `-divider`, `-right`, `-up`), native `.fh-ui-dropdown-menu[popover]` with `@supports (position-area: block-end)` Anchor Positioning, plus `<details class="fh-ui-disclosure">` + `.fh-ui-disclosure-panel` (`.fh-ui-disclosure-right`)
- **Zero-JS Form Validation:** Add `.fh-ui-form-error` after required/typed inputs — automatically revealed on `:user-invalid` after interaction!
- **Dialogs & Popups:** Native `<dialog class="fh-ui-dialog">` (Esc-to-close + `@starting-style` top-layer transitions) OR CSS-only `.fh-ui-dialog-checkbox` + `.fh-ui-dialog` + `.fh-ui-close-overlay` + `.fh-ui-dialog-content` (and `.fh-ui-popup*`)

## Feedback & Navigation
- `.fh-ui-alert` (`.fh-ui-alert-info/-success/-warning/-error` or `.info/.success/.warning/.error`, `-icon`, `-content`, `-title`, `-text`) — 100% `color-mix(in oklab, ...)` tints & hover feedback
- `.fh-ui-banner` (`.success`, `.warning`, `.error`, `.fh-ui-banner-close`, `.fh-ui-banner-checkbox`) — Zero-JS dismissible top announcement bar
- `.fh-ui-meter` (`.fh-ui-meter-lg`) — Styled native `<meter>` optimum/suboptimum/low score gauge
- `.fh-ui-feedback` (`.show`), `.fh-ui-toast` / `.fh-ui-toast-checkbox`, `.fh-ui-toast-stack` / `.fh-ui-toast-item` (supports native `popover="manual"`)
- `.fh-ui-spinner` (`.sm`/`.fh-ui-spinner-sm`, `.lg`/`.fh-ui-spinner-lg`, `.xl`), `#fh-ui-loader-overlay`
- `.fh-ui-progress` (`-sm`, `-lg`, `-bar`, `-bar-success/-warning/-error`, `-labeled`, `-label`, `-value`, `-striped`, `-animated`)
- `.fh-ui-navbar` (responsive wrap), `.fh-ui-navigation` (`.horizontal`, `.vertical`, `-item`, `-icon`)
- `.fh-ui-breadcrumbs` (`-compact`, `-transparent`, `.fh-ui-breadcrumb-item`)
- `.fh-ui-pagination` (`-sm`, `.fh-ui-pagination-item`)

## Optional Marketing Add-On (`dist/marketing.min.css`)
- `.fh-ui-hero` (`-eyebrow`, `-title`, `-lead`, `-actions`)
- `.fh-ui-feature-grid` / `.fh-ui-feature-card` / `.fh-ui-feature-icon`
- `.fh-ui-pricing-grid` / `.fh-ui-pricing-card` (`.fh-ui-pricing-featured`) / `.fh-ui-price` / `.fh-ui-pricing-features`
- `.fh-ui-testimonial` / `.fh-ui-testimonial-author`

## Utilities & Themes
- Set `data-theme="light"` or `data-theme="dark"` on `.fh-ui` (or omit to follow `prefers-color-scheme`)
- Override `--fh-primary` on `:root` or `.fh-ui` to dynamically re-theme every component via `color-mix(in oklab, ...)`
- `.fh-ui-flat` (zero blur), `data-animate="fade"|"slide"` (opt-in motion), `.fh-ui-holo-icon`
- `.fh-ui-text-center`, `.fh-ui-text-primary`, `.fh-ui-text-accent`, `.fh-ui-text-success`, `.fh-ui-text-warning`, `.fh-ui-text-error`, `.fh-ui-text-muted`, `.fh-ui-mono`
- `.fh-ui-flex`, `.fh-ui-flex-wrap`, `.fh-ui-items-center`, `.fh-ui-justify-between`, `.fh-ui-gap-xs`, `.fh-ui-gap-sm`, `.fh-ui-gap-md`, `.fh-ui-m-1..5`, `.fh-ui-p-1..5`, `.fh-ui-shadow`, `.fh-ui-glow`, `.fh-ui-blur`
