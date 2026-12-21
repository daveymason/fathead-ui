#!/usr/bin/env node
/**
 * fathead-ui-mcp — Zero-dependency stdio JSON-RPC 2.0 MCP server for FatheadUI.
 *
 * Exposes 4 read-only tools for AI coding agents:
 *   - list_components(category?)
 *   - get_component(name)
 *   - get_tokens()
 *   - validate_html(html)
 */
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

const PROTOCOL_VERSION = "2024-11-05";

// ============================================================================
// Component Catalog (exact zero-JS HTML contracts, modifiers & A11y notes)
// ============================================================================
const COMPONENTS = [
  {
    name: "container",
    aliases: ["layout", "grid", "split", "two-columns"],
    category: "layout",
    zeroJs: true,
    classes: [
      "fh-ui-container",
      "fh-ui-container-wide",
      "fh-ui-split",
      "fh-ui-grid",
      "fh-ui-two-columns",
      "fh-ui-column-content",
      "fh-ui-sidebar",
      "fh-ui-header",
      "fh-ui-footer",
      "fh-ui-divider",
      "fh-ui-divider-text",
      "fh-ui-section-divider"
    ],
    summary: "Centered @container-enabled page containers (960px / 1400px), responsive 2-column split workspaces, auto-fit grids, sidebars, and dividers.",
    modifiers: [".fh-ui-container-wide (1400px max-width)", ".fh-ui-split (responsive 2-col editor/preview)", ".fh-ui-divider.primary|.accent"],
    siblingOrderRequirements: "None. Wrap page body in <body class=\"fh-ui\" data-theme=\"light\"> (or \"dark\", or omit to follow prefers-color-scheme).",
    accessibility: "Use semantic landmarks (<header>, <main>, <aside>, <footer>) with aria-label when multiple landmarks exist.",
    html: `<main class="fh-ui-container">
  <div class="fh-ui-split">
    <section class="fh-ui-card">
      <h2>Left Pane</h2>
      <p>Adapts via @container queries and stacks on mobile.</p>
    </section>
    <section class="fh-ui-card">
      <h2>Right Pane</h2>
      <p>Zero-JS responsive layout.</p>
    </section>
  </div>
</main>`
  },
  {
    name: "card",
    aliases: ["surface", "info-card", "glass"],
    category: "surfaces",
    zeroJs: true,
    classes: [
      "fh-ui-card",
      "fh-ui-card-interactive",
      "fh-ui-info-card",
      "fh-ui-info-card-icon",
      "fh-ui-info-card-content",
      "fh-ui-info-card-title",
      "fh-ui-info-card-text",
      "fh-ui-glass",
      "fh-ui-empty"
    ],
    summary: "Grounded @container-enabled cards (no hover-jump by default), opt-in interactive lift cards, accent info cards, glass surfaces, and empty states.",
    modifiers: [".fh-ui-card-interactive or a.fh-ui-card (hover lift)", ".fh-ui-info-card.primary|.accent|.secondary|.tertiary|.with-icon", ".fh-ui-flat (disables backdrop-filter)"],
    siblingOrderRequirements: "None. Collapsible cards can use native <details class=\"fh-ui-card\"><summary>Title</summary>...</details>.",
    accessibility: "Use heading hierarchy inside cards (<h2>/<h3>). For clickable cards, prefer <a class=\"fh-ui-card\"> over clickable <div>.",
    html: `<section class="fh-ui-card">
  <h2>Card Title</h2>
  <p class="fh-ui-text-muted">Grounded elevation; does not jump on hover.</p>
</section>

<a href="#details" class="fh-ui-card fh-ui-card-interactive">
  <h3>Interactive Card</h3>
  <p>Subtle -2px lift on hover.</p>
</a>`
  },
  {
    name: "callout",
    aliases: ["note"],
    category: "surfaces",
    zeroJs: true,
    classes: ["fh-ui-callout"],
    summary: "Start-accented contextual callout block with dynamic color-mix(in oklab) background tint and localized hover feedback.",
    modifiers: [".secondary", ".success", ".warning", ".error"],
    siblingOrderRequirements: "None.",
    accessibility: "Use role=\"note\" for informational callouts or role=\"status\" when dynamically updated.",
    html: `<div class="fh-ui-callout" role="note">
  <strong>Live Primary Tint</strong> — Automatically adapts to <code>--fh-primary</code> via <code>color-mix(in oklab)</code>.
</div>`
  },
  {
    name: "stat",
    aliases: ["kpi", "stat-grid", "metrics", "delta"],
    category: "surfaces",
    zeroJs: true,
    classes: ["fh-ui-stat-grid", "fh-ui-stat", "fh-ui-stat-value", "fh-ui-stat-label", "fh-ui-stat-delta"],
    summary: "Container-query-adaptive dashboard KPI metric grid with optional .fh-ui-stat-delta (.up / .down) trend chips.",
    modifiers: [".fh-ui-text-primary", ".fh-ui-text-success", ".fh-ui-text-warning", ".fh-ui-text-error", ".fh-ui-stat-delta.up", ".fh-ui-stat-delta.down"],
    siblingOrderRequirements: "Place .fh-ui-stat tiles directly inside .fh-ui-stat-grid.",
    accessibility: "Ensure stat labels clearly describe the numeric value.",
    html: `<div class="fh-ui-stat-grid">
  <div class="fh-ui-stat">
    <div class="fh-ui-stat-value fh-ui-text-primary">99.9%</div>
    <div class="fh-ui-stat-label">Uptime</div>
    <span class="fh-ui-stat-delta up">+0.2%</span>
  </div>
  <div class="fh-ui-stat">
    <div class="fh-ui-stat-value fh-ui-text-success">0</div>
    <div class="fh-ui-stat-label">Open Findings</div>
  </div>
</div>`
  },
  {
    name: "board",
    aliases: ["kanban", "toolbar", "dot", "compact"],
    category: "layout",
    zeroJs: true,
    classes: ["fh-ui-board", "fh-ui-board-col", "fh-ui-board-head", "fh-ui-toolbar", "fh-ui-toolbar-group", "fh-ui-dot", "fh-ui-compact"],
    summary: "Horizontal snap-scroll Kanban board columns, responsive split toolbars, live semantic status dots, and compact density mode.",
    modifiers: [".fh-ui-dot.primary|.success|.warning|.error|.live", ".fh-ui-compact", ".fh-ui-no-print"],
    siblingOrderRequirements: "Place .fh-ui-board-col elements inside .fh-ui-board; place .fh-ui-toolbar-group inside .fh-ui-toolbar.",
    accessibility: "Add aria-hidden=\"true\" on decorative .fh-ui-dot indicators when adjacent text communicates state.",
    html: `<div class="fh-ui-toolbar">
  <div class="fh-ui-toolbar-group">
    <span class="fh-ui-badge"><span class="fh-ui-dot success live" aria-hidden="true"></span>Active</span>
  </div>
</div>
<div class="fh-ui-board">
  <section class="fh-ui-board-col">
    <div class="fh-ui-board-head"><span>Open</span><span class="fh-ui-badge">2</span></div>
    <div class="fh-ui-card">Task item</div>
  </section>
</div>`
  },
  {
    name: "timeline",
    aliases: ["changelog", "audit-log"],
    category: "surfaces",
    zeroJs: true,
    classes: ["fh-ui-timeline", "fh-ui-timeline-item", "fh-ui-timeline-dot", "fh-ui-timeline-time"],
    summary: "Vertical audit/changelog timeline rendered with a pure CSS ::before spine and semantic status dots.",
    modifiers: [".fh-ui-timeline-dot.success", ".fh-ui-timeline-dot.warning", ".fh-ui-timeline-dot.error"],
    siblingOrderRequirements: "Use <ol class=\"fh-ui-timeline\"> with <li class=\"fh-ui-timeline-item\"> children containing <span class=\"fh-ui-timeline-dot\"> and <time class=\"fh-ui-timeline-time\">.",
    accessibility: "Use <ol> and semantic <time datetime=\"...\"> elements; mark decorative dots aria-hidden=\"true\".",
    html: `<ol class="fh-ui-timeline">
  <li class="fh-ui-timeline-item">
    <span class="fh-ui-timeline-dot success" aria-hidden="true"></span>
    <time class="fh-ui-timeline-time" datetime="2026-12-20">Today · 13:05 UTC</time>
    <strong>Release verified clean</strong>
    <p class="fh-ui-text-muted">All automated checks passed.</p>
  </li>
</ol>`
  },
  {
    name: "stepper",
    aliases: ["wizard", "steps"],
    category: "surfaces",
    zeroJs: true,
    classes: ["fh-ui-stepper", "fh-ui-step"],
    summary: "Numbered multi-step workflow stepper using CSS counters with done, current, and upcoming states.",
    modifiers: [".fh-ui-step.done (green checkmark)", ".fh-ui-step.current (highlighted active step)"],
    siblingOrderRequirements: "Use <ol class=\"fh-ui-stepper\"> with <li class=\"fh-ui-step\"> children.",
    accessibility: "Add aria-label on <ol class=\"fh-ui-stepper\"> and aria-current=\"step\" on the .current <li>.",
    html: `<ol class="fh-ui-stepper" aria-label="Workflow progress">
  <li class="fh-ui-step done">Upload</li>
  <li class="fh-ui-step current" aria-current="step">Review</li>
  <li class="fh-ui-step">Publish</li>
</ol>`
  },
  {
    name: "list-group",
    aliases: ["list", "menu-list"],
    category: "surfaces",
    zeroJs: true,
    classes: ["fh-ui-list-group", "fh-ui-list-item", "fh-ui-list-item-action"],
    summary: "Stacked bordered list rows for navigation sidebars, settings menus, and activity feeds.",
    modifiers: [".active", ".fh-ui-list-item-action"],
    siblingOrderRequirements: "Place .fh-ui-list-item elements directly inside .fh-ui-list-group.",
    accessibility: "Use <nav class=\"fh-ui-list-group\"> with <a> items for navigation and set aria-current=\"page\" on the .active item.",
    html: `<nav class="fh-ui-list-group" aria-label="Settings sections">
  <a href="#general" class="fh-ui-list-item active" aria-current="page">General</a>
  <a href="#security" class="fh-ui-list-item">Security</a>
  <a href="#tokens" class="fh-ui-list-item">API Tokens</a>
</nav>`
  },
  {
    name: "avatar",
    aliases: ["avatar-group"],
    category: "surfaces",
    zeroJs: true,
    classes: ["fh-ui-avatar", "fh-ui-avatar-sm", "fh-ui-avatar-lg", "fh-ui-avatar-status", "fh-ui-avatar-group"],
    summary: "Circular initials or image avatars with optional presence indicator and overlapping avatar stacks.",
    modifiers: [".fh-ui-avatar-sm (28px)", ".fh-ui-avatar-lg (56px)", ".fh-ui-avatar-status"],
    siblingOrderRequirements: "Wrap multiple .fh-ui-avatar spans in .fh-ui-avatar-group for overlapping stacks.",
    accessibility: "Always include descriptive alt text on avatar <img> elements, or aria-label on initials avatars.",
    html: `<div class="fh-ui-avatar-group">
  <span class="fh-ui-avatar" aria-label="Alex Rivera">AR<span class="fh-ui-avatar-status" aria-hidden="true"></span></span>
  <span class="fh-ui-avatar">DM</span>
</div>`
  },
  {
    name: "skeleton",
    aliases: ["placeholder", "shimmer"],
    category: "surfaces",
    zeroJs: true,
    classes: ["fh-ui-skeleton", "fh-ui-skeleton-text", "fh-ui-skeleton-circle", "fh-ui-skeleton-card"],
    summary: "Reduced-motion-safe shimmer loading placeholders.",
    modifiers: [".fh-ui-skeleton-text", ".fh-ui-skeleton-circle", ".fh-ui-skeleton-card"],
    siblingOrderRequirements: "None.",
    accessibility: "Set aria-busy=\"true\" on the loading container and aria-hidden=\"true\" on individual skeleton placeholders.",
    html: `<div aria-busy="true" aria-label="Loading content">
  <span class="fh-ui-skeleton fh-ui-skeleton-text" aria-hidden="true"></span>
  <span class="fh-ui-skeleton fh-ui-skeleton-card" aria-hidden="true"></span>
</div>`
  },
  {
    name: "typography",
    aliases: ["code", "kbd", "code-block", "dl", "prose"],
    category: "typography",
    zeroJs: true,
    classes: [
      "fh-ui-main-title",
      "fh-ui-subtitle",
      "fh-ui-description",
      "fh-ui-section-title",
      "fh-ui-code",
      "fh-ui-kbd",
      "fh-ui-code-block",
      "fh-ui-code-block-header",
      "fh-ui-dl",
      "fh-ui-prose"
    ],
    summary: "Golden-ratio display headings, inline code pills, <kbd> keycaps, framed <pre> code blocks, responsive <dl> key-value grids, and markdown .fh-ui-prose.",
    modifiers: ["Responsive <dl> collapses to 1 column at container width <= 440px or viewport <= 560px"],
    siblingOrderRequirements: "Inside .fh-ui-dl, alternate <dt> and <dd> pairs.",
    accessibility: "Use semantic <kbd>, <pre><code>, and <dl><dt><dd> elements.",
    html: `<div class="fh-ui-code-block">
  <div class="fh-ui-code-block-header"><span>Install</span></div>
  <pre><code>npm install fathead-ui</code></pre>
</div>
<dl class="fh-ui-dl">
  <dt>License</dt><dd>MIT</dd>
  <dt>Shortcut</dt><dd><kbd class="fh-ui-kbd">Esc</kbd> to close</dd>
</dl>`
  },
  {
    name: "button",
    aliases: ["buttons", "button-group", "cta"],
    category: "controls",
    zeroJs: true,
    classes: ["fh-ui-button", "fh-ui-button-sm", "fh-ui-button-group"],
    summary: "WCAG AA tactile buttons (44px default min-height, 32px compact -sm) with semantic variants and responsive joined button groups.",
    modifiers: [".fh-ui-button-sm", ".secondary", ".accent", ".success", ".error", ".ghost", "disabled"],
    siblingOrderRequirements: "Place .fh-ui-button elements directly inside .fh-ui-button-group.",
    accessibility: "Always set explicit type=\"button\" (or \"submit\") on <button>. For icon-only buttons, include aria-label.",
    html: `<div class="fh-ui-button-group" role="group" aria-label="Export actions">
  <button type="button" class="fh-ui-button fh-ui-button-sm">Primary</button>
  <button type="button" class="fh-ui-button fh-ui-button-sm ghost">Secondary</button>
</div>`
  },
  {
    name: "chip",
    aliases: ["segmented", "filter-chip"],
    category: "controls",
    zeroJs: true,
    classes: ["fh-ui-chip", "fh-ui-segmented"],
    summary: "Zero-JS selectable filter chips and radio segmented controls powered by CSS :has(> input:checked).",
    modifiers: [".fh-ui-chip.active (non-checkbox active state)"],
    siblingOrderRequirements: "Nest <input type=\"checkbox\"> directly inside <label class=\"fh-ui-chip\">; nest <input type=\"radio\"> directly inside <label> children of .fh-ui-segmented.",
    accessibility: "Wrap segmented controls in role=\"radiogroup\" with aria-label and ensure all radios share the same name attribute.",
    html: `<div class="fh-ui-segmented" role="radiogroup" aria-label="View mode">
  <label><input type="radio" name="view" checked /> Table</label>
  <label><input type="radio" name="view" /> JSON</label>
</div>
<label class="fh-ui-chip"><input type="checkbox" checked /> Active Only</label>`
  },
  {
    name: "badge",
    aliases: ["pill", "tooltip"],
    category: "controls",
    zeroJs: true,
    classes: [
      "fh-ui-badge",
      "fh-ui-badge-critical",
      "fh-ui-badge-high",
      "fh-ui-badge-medium",
      "fh-ui-badge-low",
      "fh-ui-tooltip"
    ],
    summary: "WCAG AA semantic and severity pills plus zero-JS data-tooltip hover/focus tooltips.",
    modifiers: [".primary", ".secondary", ".accent", ".success", ".warning", ".error", ".fh-ui-badge-critical|-high|-medium|-low"],
    siblingOrderRequirements: "None. For tooltips, add class=\"fh-ui-tooltip\" and data-tooltip=\"Help text\" to a focusable element.",
    accessibility: "Avoid relying solely on color; pair severity badges with explicit text labels.",
    html: `<span class="fh-ui-badge primary">v0.4.0</span>
<span class="fh-ui-badge fh-ui-badge-critical">Critical</span>
<button type="button" class="fh-ui-button fh-ui-button-sm ghost fh-ui-tooltip" data-tooltip="Zero-JS tooltip">Hover or Focus</button>`
  },
  {
    name: "table",
    aliases: ["data-table", "tables"],
    category: "tables",
    zeroJs: true,
    classes: [
      "fh-ui-table-responsive",
      "fh-ui-table",
      "fh-ui-table-hover",
      "fh-ui-table-striped",
      "fh-ui-table-compact",
      "fh-ui-table-bordered"
    ],
    summary: "WCAG AA high-contrast responsive tables with color-mix primary header tint, hover rows, striping, compact density, and bordered modifiers.",
    modifiers: [".fh-ui-table-hover", ".fh-ui-table-striped", ".fh-ui-table-compact", ".fh-ui-table-bordered"],
    siblingOrderRequirements: "Wrap <table class=\"fh-ui-table\"> inside <div class=\"fh-ui-table-responsive\"> for horizontal scrolling on narrow viewports.",
    accessibility: "Use <thead>, <th scope=\"col\">, and <tbody> (plus <caption> or aria-label where helpful).",
    html: `<div class="fh-ui-table-responsive">
  <table class="fh-ui-table fh-ui-table-hover fh-ui-table-compact">
    <thead>
      <tr><th scope="col">Rule</th><th scope="col">Severity</th><th scope="col">Status</th></tr>
    </thead>
    <tbody>
      <tr><td><span class="fh-ui-code">PT001</span></td><td><span class="fh-ui-badge fh-ui-badge-critical">Critical</span></td><td>Enforced</td></tr>
    </tbody>
  </table>
</div>`
  },
  {
    name: "form",
    aliases: ["forms", "input", "textarea", "select", "switch", "checkbox", "radio", "range", "dropzone", "validation"],
    category: "forms",
    zeroJs: true,
    classes: [
      "fh-ui-form-group",
      "fh-ui-form-label",
      "fh-ui-form-help",
      "fh-ui-form-error",
      "fh-ui-form-floating",
      "fh-ui-input",
      "fh-ui-form-input",
      "fh-ui-input-sm",
      "fh-ui-textarea",
      "fh-ui-textarea-code",
      "fh-ui-select",
      "fh-ui-select-sm",
      "fh-ui-input-group",
      "fh-ui-input-combo",
      "fh-ui-input-combo-text",
      "fh-ui-input-icon",
      "fh-ui-input-icon-left",
      "fh-ui-input-icon-right",
      "fh-ui-input-with-icon-left",
      "fh-ui-input-with-icon-right",
      "fh-ui-checkbox",
      "fh-ui-checkbox-group",
      "fh-ui-checkbox-mark",
      "fh-ui-radio",
      "fh-ui-radio-group",
      "fh-ui-radio-mark",
      "fh-ui-switch",
      "fh-ui-switch-input",
      "fh-ui-switch-slider",
      "fh-ui-range-container",
      "fh-ui-range",
      "fh-ui-range-value",
      "fh-ui-dropzone",
      "fh-ui-dropzone-sm"
    ],
    summary: "Complete accessible form controls with zero-JS :user-invalid constraint validation, switches, custom checkboxes/radios, code textareas, and compact file dropzones.",
    modifiers: [".fh-ui-input-sm", ".fh-ui-select-sm", ".fh-ui-textarea-code", ".fh-ui-dropzone-sm", ".valid", ".invalid"],
    siblingOrderRequirements: "For zero-JS :user-invalid errors, place .fh-ui-form-error directly inside .fh-ui-form-group (or immediately after the input). For .fh-ui-switch, place .fh-ui-switch-input immediately before .fh-ui-switch-slider.",
    accessibility: "Always pair inputs with <label for=\"...\">. Link .fh-ui-form-error via aria-describedby where appropriate.",
    html: `<div class="fh-ui-form-group">
  <label for="contact-email" class="fh-ui-form-label">Email Address</label>
  <input id="contact-email" type="email" required class="fh-ui-input" placeholder="you@example.com" />
  <div class="fh-ui-form-error">Enter a valid email address.</div>
</div>

<label class="fh-ui-switch">
  <input type="checkbox" class="fh-ui-switch-input" />
  <span class="fh-ui-switch-slider" aria-hidden="true"></span>
  <span>Enable alerts</span>
</label>`
  },
  {
    name: "tabs",
    aliases: ["css-tabs", "horizontal-tabs"],
    category: "interactive",
    zeroJs: true,
    classes: [
      "fh-ui-tabs",
      "fh-ui-tabs-vertical",
      "fh-ui-css-tab-input",
      "fh-ui-tabs-nav",
      "fh-ui-tab-item",
      "fh-ui-tabs-content",
      "fh-ui-tab-pane",
      "fh-ui-css-tabs",
      "fh-ui-css-tabs-labels",
      "fh-ui-css-tab-label",
      "fh-ui-css-tab-content"
    ],
    summary: "Zero-JS horizontal tabs (1–6 tabs) powered by CSS :has() without custom IDs in CSS, plus interleaved CSS-only tabs and vertical tabs.",
    modifiers: [".fh-ui-tabs-vertical", ".active (for JS-driven tabs)"],
    siblingOrderRequirements: "CRITICAL: Inside .fh-ui-tabs, ALL <input type=\"radio\" class=\"fh-ui-css-tab-input\"> elements MUST be direct children placed BEFORE .fh-ui-tabs-nav and .fh-ui-tabs-content (max 6 tabs). Each radio id must match its corresponding <label for=\"...\" class=\"fh-ui-tab-item\"> in matching order (1..N).",
    accessibility: "Add role=\"tablist\" on .fh-ui-tabs-nav and shared name=\"...\" on all radio inputs in the group.",
    html: `<div class="fh-ui-tabs">
  <input type="radio" name="demo-tabs" id="tab-1" class="fh-ui-css-tab-input" checked />
  <input type="radio" name="demo-tabs" id="tab-2" class="fh-ui-css-tab-input" />
  <div class="fh-ui-tabs-nav" role="tablist">
    <label for="tab-1" class="fh-ui-tab-item">Overview</label>
    <label for="tab-2" class="fh-ui-tab-item">Details</label>
  </div>
  <div class="fh-ui-tabs-content">
    <div class="fh-ui-tab-pane">First tab panel content.</div>
    <div class="fh-ui-tab-pane">Second tab panel content.</div>
  </div>
</div>`
  },
  {
    name: "accordion",
    aliases: ["css-accordion", "details"],
    category: "interactive",
    zeroJs: true,
    classes: [
      "fh-ui-accordion",
      "fh-ui-accordion-item",
      "fh-ui-accordion-header",
      "fh-ui-accordion-body",
      "fh-ui-css-accordion",
      "fh-ui-css-accordion-item",
      "fh-ui-css-accordion-checkbox",
      "fh-ui-css-accordion-header",
      "fh-ui-css-accordion-content"
    ],
    summary: "Zero-JS exclusive accordion using native <details name=\"...\"> with smooth ::details-content transitions and pure CSS chevron.",
    modifiers: ["Add matching name=\"...\" attribute to <details> elements for single-open exclusive behavior"],
    siblingOrderRequirements: "For native accordion, place <details> directly inside .fh-ui-accordion. For legacy checkbox .fh-ui-css-accordion, place .fh-ui-css-accordion-checkbox immediately BEFORE .fh-ui-css-accordion-header and before .fh-ui-css-accordion-content.",
    accessibility: "Prefer native <details><summary> inside .fh-ui-accordion for built-in keyboard navigation and screen-reader disclosure state.",
    html: `<div class="fh-ui-accordion">
  <details name="faq-group" open>
    <summary>How does FatheadUI work without JS?</summary>
    <p>It uses native HTML5 primitives (&lt;details&gt;, &lt;dialog&gt;, [popover]) and modern CSS (:has(), :user-invalid).</p>
  </details>
  <details name="faq-group">
    <summary>Is it strict CSP compatible?</summary>
    <p>Yes — zero inline scripts or inline styles required.</p>
  </details>
</div>`
  },
  {
    name: "drawer",
    aliases: ["off-canvas", "sidebar-drawer"],
    category: "interactive",
    zeroJs: true,
    classes: ["fh-ui-drawer-checkbox", "fh-ui-drawer", "fh-ui-drawer-right", "fh-ui-drawer-panel"],
    summary: "Zero-JS off-canvas slide-out drawer available in both native [popover] (recommended, Esc-to-close + @starting-style) and checkbox-sibling variants.",
    modifiers: [".fh-ui-drawer-right (slides from right edge in checkbox mode)", "[popover] on .fh-ui-drawer-panel (top-layer native mode)"],
    siblingOrderRequirements: "CRITICAL (checkbox variant): <input type=\"checkbox\" class=\"fh-ui-drawer-checkbox\"> MUST immediately precede <div class=\"fh-ui-drawer\"> (+ adjacent sibling combinator). Native [popover] variant has no sibling-order constraint.",
    accessibility: "Add aria-label on the drawer <aside> and provide an explicit close button inside the panel.",
    html: `<!-- Recommended: Native [popover] Drawer (Esc-to-close, zero JS) -->
<button type="button" class="fh-ui-button fh-ui-button-sm" popovertarget="nav-drawer">Open Menu</button>
<aside id="nav-drawer" popover class="fh-ui-drawer-panel" aria-label="Site navigation">
  <div class="fh-ui-flex fh-ui-items-center fh-ui-justify-between">
    <h3>Menu</h3>
    <button type="button" class="fh-ui-button fh-ui-button-sm ghost" popovertarget="nav-drawer" popovertargetaction="hide" aria-label="Close menu">✕</button>
  </div>
</aside>

<!-- Alternative: Checkbox Sibling Drawer -->
<input type="checkbox" id="drawer-toggle" class="fh-ui-drawer-checkbox" />
<div class="fh-ui-drawer" role="dialog" aria-label="Drawer">
  <label for="drawer-toggle" class="fh-ui-close-overlay" aria-label="Close drawer"></label>
  <div class="fh-ui-drawer-panel">
    <p>Drawer content</p>
  </div>
</div>`
  },
  {
    name: "dropdown",
    aliases: ["popover", "disclosure", "css-dropdown"],
    category: "interactive",
    zeroJs: true,
    classes: [
      "fh-ui-dropdown",
      "fh-ui-dropdown-toggle",
      "fh-ui-dropdown-menu",
      "fh-ui-dropdown-item",
      "fh-ui-dropdown-divider",
      "fh-ui-dropdown-right",
      "fh-ui-dropdown-up",
      "fh-ui-css-dropdown",
      "fh-ui-css-dropdown-checkbox",
      "fh-ui-css-dropdown-toggle",
      "fh-ui-css-dropdown-menu",
      "fh-ui-css-dropdown-item",
      "fh-ui-css-dropdown-divider",
      "fh-ui-disclosure",
      "fh-ui-disclosure-panel",
      "fh-ui-disclosure-right"
    ],
    summary: "Action menus using native [popover] with CSS Anchor Positioning (@supports (position-area: block-end)), native <details class=\"fh-ui-disclosure\">, or checkbox CSS-only dropdown.",
    modifiers: [".fh-ui-dropdown-right", ".fh-ui-dropdown-up", ".fh-ui-disclosure-right", "[popover=\"auto\"]"],
    siblingOrderRequirements: "For .fh-ui-css-dropdown, .fh-ui-css-dropdown-checkbox MUST precede .fh-ui-css-dropdown-menu as a sibling (~). Native [popover] and <details class=\"fh-ui-disclosure\"> have no sibling-order constraint.",
    accessibility: "Use <button type=\"button\"> items or <a> links inside .fh-ui-dropdown-menu; native popover=\"auto\" provides light-dismiss and Esc-to-close.",
    html: `<button type="button" class="fh-ui-button fh-ui-button-sm ghost" popovertarget="actions-menu">Actions ▾</button>
<div id="actions-menu" popover="auto" class="fh-ui-dropdown-menu">
  <a href="#export" class="fh-ui-dropdown-item">Export JSON</a>
  <div class="fh-ui-dropdown-divider"></div>
  <a href="#delete" class="fh-ui-dropdown-item">Delete</a>
</div>`
  },
  {
    name: "dialog",
    aliases: ["modal", "popup"],
    category: "interactive",
    zeroJs: true,
    classes: [
      "fh-ui-dialog",
      "fh-ui-dialog-checkbox",
      "fh-ui-dialog-content",
      "fh-ui-close-overlay",
      "fh-ui-popup",
      "fh-ui-popup-checkbox",
      "fh-ui-popup-content"
    ],
    summary: "Grounded modal dialogs supporting native <dialog class=\"fh-ui-dialog\"> (@starting-style top-layer animations + Esc-to-close) and zero-JS checkbox sibling modals.",
    modifiers: ["Native <dialog class=\"fh-ui-dialog\"> (open via showModal() or form method=\"dialog\")", "Checkbox .fh-ui-dialog-checkbox + .fh-ui-dialog"],
    siblingOrderRequirements: "CRITICAL (checkbox variant): <input type=\"checkbox\" class=\"fh-ui-dialog-checkbox\"> MUST immediately precede <div class=\"fh-ui-dialog\"> (+ adjacent sibling combinator). Native <dialog> has no sibling-order constraint.",
    accessibility: "Always provide aria-labelledby (pointing to the dialog heading) or aria-label on <dialog class=\"fh-ui-dialog\">.",
    html: `<!-- Recommended: Native <dialog> -->
<dialog id="confirm-dialog" class="fh-ui-dialog" aria-labelledby="confirm-title">
  <h3 id="confirm-title">Confirm Action</h3>
  <p class="fh-ui-text-muted">Press Esc or click Close to dismiss.</p>
  <form method="dialog" class="popup-button-container">
    <button type="submit" class="fh-ui-button fh-ui-button-sm">Close</button>
  </form>
</dialog>

<!-- Alternative: Zero-JS Checkbox Modal -->
<label for="modal-open" class="fh-ui-button fh-ui-button-sm">Open Modal</label>
<input type="checkbox" id="modal-open" class="fh-ui-dialog-checkbox" />
<div class="fh-ui-dialog" role="dialog" aria-labelledby="css-modal-title">
  <label for="modal-open" class="fh-ui-close-overlay" aria-label="Close modal"></label>
  <div class="fh-ui-dialog-content">
    <h3 id="css-modal-title">Zero-JS Modal</h3>
    <p>Opens and closes with pure CSS.</p>
  </div>
</div>`
  },
  {
    name: "alert",
    aliases: ["alerts", "feedback"],
    category: "feedback",
    zeroJs: true,
    classes: [
      "fh-ui-alert",
      "fh-ui-alert-info",
      "fh-ui-alert-success",
      "fh-ui-alert-warning",
      "fh-ui-alert-error",
      "fh-ui-alert-icon",
      "fh-ui-alert-content",
      "fh-ui-alert-title",
      "fh-ui-alert-text",
      "fh-ui-feedback"
    ],
    summary: "Semantic contextual alerts using 100% color-mix(in oklab) tints, WCAG AA titles, and subtle localized hover feedback.",
    modifiers: [".fh-ui-alert-info|.info", ".fh-ui-alert-success|.success", ".fh-ui-alert-warning|.warning", ".fh-ui-alert-error|.error"],
    siblingOrderRequirements: "None.",
    accessibility: "Use role=\"alert\" for urgent error/warning notifications and role=\"status\" for polite updates.",
    html: `<div class="fh-ui-alert fh-ui-alert-info" role="status">
  <span class="fh-ui-alert-icon" aria-hidden="true">ℹ️</span>
  <div class="fh-ui-alert-content">
    <p class="fh-ui-alert-title">Heads up</p>
    <p class="fh-ui-alert-text">All tint and border tokens derive from <code>--fh-primary</code>.</p>
  </div>
</div>`
  },
  {
    name: "banner",
    aliases: ["announcement"],
    category: "feedback",
    zeroJs: true,
    classes: ["fh-ui-banner-checkbox", "fh-ui-banner", "fh-ui-banner-close"],
    summary: "Zero-JS dismissible full-width top announcement bar placed above .fh-ui-navbar.",
    modifiers: [".success", ".warning", ".error"],
    siblingOrderRequirements: "CRITICAL: <input type=\"checkbox\" id=\"...\" class=\"fh-ui-banner-checkbox\"> MUST immediately precede <div class=\"fh-ui-banner\"> (+ adjacent sibling combinator). The close button inside must be <label for=\"same-id\" class=\"fh-ui-banner-close\">.",
    accessibility: "Add role=\"region\" aria-label=\"Announcement\" on .fh-ui-banner and aria-label=\"Dismiss announcement\" on .fh-ui-banner-close.",
    html: `<input type="checkbox" id="banner-dismiss" class="fh-ui-banner-checkbox" />
<div class="fh-ui-banner" role="region" aria-label="Announcement">
  <span><strong>FatheadUI v0.4.0</strong> is now live.</span>
  <label for="banner-dismiss" class="fh-ui-banner-close" aria-label="Dismiss announcement">✕</label>
</div>`
  },
  {
    name: "toast",
    aliases: ["toast-stack", "notification"],
    category: "feedback",
    zeroJs: true,
    classes: ["fh-ui-toast", "fh-ui-toast-checkbox", "fh-ui-toast-stack", "fh-ui-toast-item"],
    summary: "Corner-anchored stackable notification rail and native popover=\"manual\" toast items with @starting-style transitions.",
    modifiers: [".success", ".warning", ".error", "popover=\"manual\""],
    siblingOrderRequirements: "For legacy checkbox .fh-ui-toast, .fh-ui-toast-checkbox MUST immediately precede .fh-ui-toast (+). Native popover=\"manual\" .fh-ui-toast-item has no sibling-order constraint.",
    accessibility: "Wrap toast regions in role=\"region\" aria-label=\"Notifications\" (or aria-live=\"polite\") and provide an accessible close button.",
    html: `<button type="button" class="fh-ui-button fh-ui-button-sm" popovertarget="save-toast" popovertargetaction="show">Show Toast</button>
<div role="region" aria-label="Notifications">
  <div id="save-toast" popover="manual" class="fh-ui-toast-item success">
    <span>Changes saved.</span>
    <button type="button" class="fh-ui-button fh-ui-button-sm ghost" popovertarget="save-toast" popovertargetaction="hide" aria-label="Close notification">✕</button>
  </div>
</div>`
  },
  {
    name: "meter",
    aliases: ["progress", "spinner", "gauge", "loader"],
    category: "feedback",
    zeroJs: true,
    classes: [
      "fh-ui-meter",
      "fh-ui-meter-lg",
      "fh-ui-progress",
      "fh-ui-progress-sm",
      "fh-ui-progress-lg",
      "fh-ui-progress-bar",
      "fh-ui-progress-bar-success",
      "fh-ui-progress-bar-warning",
      "fh-ui-progress-bar-error",
      "fh-ui-progress-labeled",
      "fh-ui-progress-label",
      "fh-ui-progress-value",
      "fh-ui-progress-striped",
      "fh-ui-progress-animated",
      "fh-ui-spinner",
      "fh-ui-spinner-sm",
      "fh-ui-spinner-lg"
    ],
    summary: "Styled native <meter> score gauges (optimum/suboptimum/low), progress bars, and reduced-motion-safe dual-ring spinners.",
    modifiers: [".fh-ui-meter-lg", ".fh-ui-progress-sm|-lg|-striped|-animated", ".fh-ui-spinner-sm|-lg|.xl"],
    siblingOrderRequirements: "None.",
    accessibility: "Provide fallback text inside <meter> and role=\"status\" aria-label=\"Loading\" on .fh-ui-spinner.",
    html: `<label for="score-meter" class="fh-ui-form-label">Readiness Score (92%)</label>
<meter id="score-meter" class="fh-ui-meter fh-ui-meter-lg" min="0" max="100" low="40" high="80" optimum="95" value="92">92%</meter>`
  },
  {
    name: "navbar",
    aliases: ["navigation", "breadcrumbs", "pagination"],
    category: "navigation",
    zeroJs: true,
    classes: [
      "fh-ui-navbar",
      "fh-ui-navigation",
      "fh-ui-navigation-item",
      "fh-ui-navigation-icon",
      "fh-ui-breadcrumbs",
      "fh-ui-breadcrumbs-compact",
      "fh-ui-breadcrumbs-transparent",
      "fh-ui-breadcrumb-item",
      "fh-ui-pagination",
      "fh-ui-pagination-sm",
      "fh-ui-pagination-item"
    ],
    summary: "Sticky wrapping navbar, horizontal/vertical navigation bars, breadcrumbs, and pagination controls.",
    modifiers: [".fh-ui-navigation.horizontal|.vertical", ".fh-ui-breadcrumbs-compact", ".fh-ui-pagination-sm", ".active", ".disabled"],
    siblingOrderRequirements: "None.",
    accessibility: "Use <header class=\"fh-ui-navbar\">, <nav aria-label=\"Breadcrumb\"> with <ol class=\"fh-ui-breadcrumbs\">, and aria-current=\"page\" on active items.",
    html: `<header class="fh-ui-navbar">
  <strong>App Name</strong>
  <nav class="fh-ui-flex fh-ui-gap-sm" aria-label="Primary">
    <a href="#home" class="fh-ui-navigation-item active" aria-current="page">Home</a>
    <a href="#docs" class="fh-ui-navigation-item">Docs</a>
  </nav>
</header>`
  },
  {
    name: "marketing",
    aliases: ["hero", "features", "pricing", "testimonial"],
    category: "marketing",
    zeroJs: true,
    classes: [
      "fh-ui-hero",
      "fh-ui-hero-eyebrow",
      "fh-ui-hero-title",
      "fh-ui-hero-lead",
      "fh-ui-hero-actions",
      "fh-ui-feature-grid",
      "fh-ui-feature-card",
      "fh-ui-feature-icon",
      "fh-ui-pricing-grid",
      "fh-ui-pricing-card",
      "fh-ui-pricing-featured",
      "fh-ui-price",
      "fh-ui-pricing-features",
      "fh-ui-testimonial",
      "fh-ui-testimonial-author"
    ],
    summary: "Optional ~0.9 KB gzipped add-on (`fathead-ui/marketing.css`) for landing page heroes, feature grids, pricing cards, and testimonials.",
    modifiers: [".fh-ui-pricing-featured"],
    siblingOrderRequirements: "Requires importing `dist/marketing.min.css` (or `fathead-ui/marketing.css`) alongside core CSS.",
    accessibility: "Use one <h1> (.fh-ui-hero-title) per page and <blockquote> inside .fh-ui-testimonial.",
    html: `<section class="fh-ui-hero">
  <span class="fh-ui-badge primary fh-ui-hero-eyebrow">Zero-JS CSS Kit</span>
  <h1 class="fh-ui-hero-title">Build Fast, Strict-CSP UIs</h1>
  <p class="fh-ui-hero-lead">Drop in one ~10 KB CSS file and ship accessible interfaces with zero JS.</p>
  <div class="fh-ui-hero-actions">
    <a href="#start" class="fh-ui-button">Get Started</a>
  </div>
</section>`
  },
  {
    name: "utilities",
    aliases: ["helpers", "flat", "spacing", "flex", "theme"],
    category: "utilities",
    zeroJs: true,
    classes: [
      "fh-ui",
      "fh-ui-flat",
      "fh-ui-text-center",
      "fh-ui-text-primary",
      "fh-ui-text-accent",
      "fh-ui-text-success",
      "fh-ui-text-warning",
      "fh-ui-text-error",
      "fh-ui-text-muted",
      "fh-ui-mono",
      "fh-ui-flex",
      "fh-ui-flex-wrap",
      "fh-ui-items-center",
      "fh-ui-justify-between",
      "fh-ui-gap-xs",
      "fh-ui-gap-sm",
      "fh-ui-gap-md",
      "fh-ui-m-1",
      "fh-ui-m-2",
      "fh-ui-m-3",
      "fh-ui-m-4",
      "fh-ui-m-5",
      "fh-ui-p-1",
      "fh-ui-p-2",
      "fh-ui-p-3",
      "fh-ui-p-4",
      "fh-ui-p-5",
      "fh-ui-shadow",
      "fh-ui-glow",
      "fh-ui-blur",
      "fh-ui-holo-icon"
    ],
    summary: "Theme root (.fh-ui), zero-blur flat opt-out (.fh-ui-flat), flex & gap helpers, golden-ratio margin/padding scale, semantic text colors, and opt-in [data-animate] entrances.",
    modifiers: ["data-theme=\"light\"|\"dark\"", "data-animate=\"fade\"|\"slide\""],
    siblingOrderRequirements: "Apply .fh-ui on <body> (or root wrapper). Prefer utility classes over inline style= attributes for strict CSP.",
    accessibility: "Animations on [data-animate] automatically respect @media (prefers-reduced-motion: no-preference).",
    html: `<div class="fh-ui-flex fh-ui-flex-wrap fh-ui-items-center fh-ui-justify-between fh-ui-gap-sm">
  <span class="fh-ui-text-primary fh-ui-mono">v0.4.0</span>
  <span class="fh-ui-text-muted">Strict CSP ready</span>
</div>`
  }
];

// ============================================================================
// Live Token Parser (src/tokens.css)
// ============================================================================
function parseTokensLive() {
  const tokensPath = path.join(root, "src", "tokens.css");
  const css = fs.readFileSync(tokensPath, "utf8");
  const lines = css.split(/\r?\n/);

  const groups = {
    darkDefaults: [],
    derivedColorMix: [],
    lightTheme: []
  };

  let currentSection = "darkDefaults";
  let inPrefersLight = false;
  let depth = 0;
  let prefersLightDepth = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.includes("@media (prefers-color-scheme: light)")) {
      inPrefersLight = true;
      prefersLightDepth = depth;
    } else if (/^:root,\s*$/.test(line) || line.startsWith(".fh-ui {")) {
      if (!inPrefersLight) currentSection = "derivedColorMix";
    } else if (line.includes('.fh-ui[data-theme="light"]')) {
      currentSection = "lightTheme";
    }

    const openBraces = (line.match(/\{/g) || []).length;
    const closeBraces = (line.match(/\}/g) || []).length;
    depth += openBraces - closeBraces;

    if (inPrefersLight && depth <= prefersLightDepth) {
      inPrefersLight = false;
      continue;
    }
    if (inPrefersLight) continue; // Duplicate of lightTheme block for auto prefers-color-scheme

    const m = line.match(/^(--fh-[a-z0-9-]+)\s*:\s*([^;]+);/i);
    if (m) {
      const token = { name: m[1], value: m[2].trim() };
      groups[currentSection].push(token);
    }
  }

  return {
    version: pkg.version,
    source: "src/tokens.css",
    counts: {
      darkDefaults: groups.darkDefaults.length,
      derivedColorMix: groups.derivedColorMix.length,
      lightTheme: groups.lightTheme.length
    },
    tokens: groups,
    themingGuidance: {
      themeAttribute: "Set data-theme=\"light\" or data-theme=\"dark\" on <body class=\"fh-ui\">, or omit data-theme to automatically follow OS prefers-color-scheme.",
      colorMixTheming: "FatheadUI is 100% color-mix(in oklab, ...) powered (0 *-rgb tokens). Override --fh-primary (or --fh-success, --fh-warning, --fh-error, --fh-accent) on :root or .fh-ui and every soft background tint, border, glow, table header, alert, and dark-mode foreground text token (--fh-*-text) recomputes automatically.",
      wcagContrastNote: "Default semantic tokens (--fh-primary #0066CC, --fh-success #147D42, --fh-error #C92A2A, --fh-warning #B45309, --fh-accent #B84A00, --fh-secondary #6A0DAD) achieve >= 4.5:1 WCAG AA contrast with #fff on solid buttons/badges. In dark mode, --fh-*-text tokens lighten automatically via color-mix(in oklab, var(--fh-*) 55%, #fff) for >= 4.5:1 text contrast on dark surfaces.",
      strictCsp: "Place theme overrides in an external stylesheet (never inline style= attributes) to maintain strict CSP (style-src 'self'). Add .fh-ui-flat on body to disable backdrop-filter blur."
    }
  };
}

// ============================================================================
// Dynamic CSS Class Extractor (dist/fathead-ui.css + dist/marketing.css)
// ============================================================================
let cachedValidClasses = null;

function getValidFhClasses() {
  if (cachedValidClasses) return cachedValidClasses;
  const files = [
    path.join(root, "dist", "fathead-ui.css"),
    path.join(root, "dist", "marketing.css")
  ];
  let combined = "";
  for (const f of files) {
    if (fs.existsSync(f)) combined += "\n" + fs.readFileSync(f, "utf8");
  }
  if (!combined) {
    const srcDir = path.join(root, "src");
    for (const f of fs.readdirSync(srcDir)) {
      if (f.endsWith(".css")) combined += "\n" + fs.readFileSync(path.join(srcDir, f), "utf8");
    }
  }
  // Strip CSS comments so commented examples don't pollute valid class set
  const stripped = combined.replace(/\/\*[\s\S]*?\*\//g, "");
  const classes = new Set(["fh-ui"]);
  const re = /\.(fh-ui(?:-[a-z0-9-]+)?)(?=[^a-zA-Z0-9_-]|$)/g;
  let m;
  while ((m = re.exec(stripped)) !== null) {
    classes.add(m[1]);
  }
  cachedValidClasses = classes;
  return classes;
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function suggestClasses(unknown, validSet) {
  const scored = [];
  for (const cls of validSet) {
    const dist = levenshtein(unknown, cls);
    if (dist <= 6 || cls.includes(unknown.replace("fh-ui-", ""))) {
      scored.push({ cls, dist });
    }
  }
  scored.sort((a, b) => a.dist - b.dist || a.cls.localeCompare(b.cls));
  return scored.slice(0, 3).map((s) => `.${s.cls}`);
}

// ============================================================================
// Lightweight Zero-Dependency HTML Tree Parser for validate_html
// ============================================================================
const VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr"
]);

function parseAttributes(raw) {
  const attrs = Object.create(null);
  const re = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(raw)) !== null) {
    const key = m[1].toLowerCase();
    const val = m[2] ?? m[3] ?? m[4] ?? "";
    attrs[key] = val;
  }
  return attrs;
}

function parseHtmlTree(html) {
  const rootNode = { tag: "#root", attrs: {}, classes: [], children: [], text: "" };
  const stack = [rootNode];
  // Strip comments and doctype
  const cleaned = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<!DOCTYPE[^>]*>/gi, "");
  const tokenRe = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*?)(\/?)>|([^<]+)/g;
  let m;
  let skipRawTag = null;

  while ((m = tokenRe.exec(cleaned)) !== null) {
    if (m[5] !== undefined) {
      if (!skipRawTag) {
        stack[stack.length - 1].text += m[5];
      }
      continue;
    }
    const isClose = m[1] === "/";
    const tag = m[2].toLowerCase();
    const attrStr = m[3] || "";
    const selfClosing = m[4] === "/" || VOID_TAGS.has(tag);

    if (skipRawTag) {
      if (isClose && tag === skipRawTag) skipRawTag = null;
      continue;
    }

    if (isClose) {
      for (let i = stack.length - 1; i >= 1; i--) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }

    if (tag === "script" || tag === "style") {
      if (!selfClosing) skipRawTag = tag;
      continue;
    }

    const attrs = parseAttributes(attrStr);
    const classes = (attrs.class || "").trim().split(/\s+/).filter(Boolean);
    const node = {
      tag,
      attrs,
      classes,
      children: [],
      text: "",
      parent: stack[stack.length - 1]
    };
    stack[stack.length - 1].children.push(node);
    if (!selfClosing) {
      stack.push(node);
    }
  }

  return rootNode;
}

function walkTree(node, visitor) {
  visitor(node);
  for (const child of node.children) {
    walkTree(child, visitor);
  }
}

function hasClass(node, cls) {
  return node.classes.includes(cls);
}

function getAllText(node) {
  let out = node.text || "";
  for (const c of node.children) out += " " + getAllText(c);
  return out.trim();
}

const MAX_VALIDATE_HTML_BYTES = 256 * 1024;

function validateHtml(html) {
  if (Buffer.byteLength(String(html), "utf8") > MAX_VALIDATE_HTML_BYTES) {
    return {
      valid: false,
      summary: { elements: 0, fatheadClassesUsed: 0, errors: 1, warnings: 0 },
      errors: [{ rule: "input-too-large", message: `HTML snippet exceeds ${MAX_VALIDATE_HTML_BYTES} byte safety limit.` }],
      warnings: []
    };
  }
  const validClasses = getValidFhClasses();
  const tree = parseHtmlTree(html);
  const errors = [];
  const warnings = [];
  const usedFhClasses = new Set();
  const allIds = new Set();
  const labelForIds = new Set();
  let elementCount = 0;

  walkTree(tree, (node) => {
    if (node.tag === "#root") return;
    elementCount++;
    if (node.attrs.id) allIds.add(node.attrs.id);
    if (node.tag === "label" && node.attrs.for) labelForIds.add(node.attrs.for);
  });

  // 1. Class validity, CSP inline style, and per-element A11y checks
  walkTree(tree, (node) => {
    if (node.tag === "#root") return;

    // Unknown .fh-ui-* classes
    for (const cls of node.classes) {
      if (cls === "fh-ui" || cls.startsWith("fh-ui-")) {
        usedFhClasses.add(cls);
        if (!validClasses.has(cls)) {
          const suggestions = suggestClasses(cls, validClasses);
          errors.push({
            rule: "unknown-class",
            element: `<${node.tag}>`,
            className: cls,
            message: `Unknown FatheadUI class ".${cls}".` +
              (suggestions.length ? ` Did you mean: ${suggestions.join(", ")}?` : "")
          });
        }
      }
    }

    // Strict CSP: inline style= attribute
    if (Object.prototype.hasOwnProperty.call(node.attrs, "style")) {
      warnings.push({
        rule: "csp-inline-style",
        element: `<${node.tag}>`,
        message: `Inline style="${node.attrs.style}" violates strict CSP (style-src 'self'). Use FatheadUI utility classes or an external stylesheet instead.`
      });
    }

    // A11y: <dialog class="fh-ui-dialog"> should have aria-label or aria-labelledby
    if (node.tag === "dialog" && hasClass(node, "fh-ui-dialog")) {
      if (!node.attrs["aria-label"] && !node.attrs["aria-labelledby"]) {
        warnings.push({
          rule: "a11y-dialog-label",
          element: `<dialog>`,
          message: `<dialog class="fh-ui-dialog"> is missing aria-label or aria-labelledby.`
        });
      }
    }

    // A11y: .fh-ui-tabs-nav should have role="tablist"
    if (hasClass(node, "fh-ui-tabs-nav") && node.attrs.role !== "tablist") {
      warnings.push({
        rule: "a11y-tablist-role",
        element: `<${node.tag} class="fh-ui-tabs-nav">`,
        message: `.fh-ui-tabs-nav should include role="tablist" for screen readers.`
      });
    }

    // A11y: .fh-ui-banner-close should have aria-label
    if (hasClass(node, "fh-ui-banner-close") && !node.attrs["aria-label"]) {
      warnings.push({
        rule: "a11y-banner-close-label",
        element: `<${node.tag} class="fh-ui-banner-close">`,
        message: `.fh-ui-banner-close should include an accessible aria-label (e.g. aria-label="Dismiss announcement").`
      });
    }

    // A11y: <img> missing alt
    if (node.tag === "img" && !Object.prototype.hasOwnProperty.call(node.attrs, "alt")) {
      warnings.push({
        rule: "a11y-img-alt",
        element: "<img>",
        message: "<img> element is missing an alt attribute (use alt=\"\" for decorative images)."
      });
    }

    // A11y: empty/icon-only <button> without aria-label
    if (node.tag === "button") {
      const text = getAllText(node);
      if (!text && !node.attrs["aria-label"] && !node.attrs["aria-labelledby"]) {
        warnings.push({
          rule: "a11y-button-name",
          element: "<button>",
          message: "<button> has no visible text and is missing aria-label or aria-labelledby."
        });
      }
    }

    // A11y: form controls missing accessible label
    if (
      (node.tag === "input" || node.tag === "textarea" || node.tag === "select") &&
      node.attrs.type !== "hidden" &&
      !hasClass(node, "fh-ui-css-tab-input") &&
      !hasClass(node, "fh-ui-banner-checkbox") &&
      !hasClass(node, "fh-ui-drawer-checkbox") &&
      !hasClass(node, "fh-ui-dialog-checkbox") &&
      !hasClass(node, "fh-ui-popup-checkbox") &&
      !hasClass(node, "fh-ui-toast-checkbox") &&
      !hasClass(node, "fh-ui-css-dropdown-checkbox") &&
      !hasClass(node, "fh-ui-css-accordion-checkbox")
    ) {
      let insideLabel = false;
      let cur = node.parent;
      while (cur) {
        if (cur.tag === "label") { insideLabel = true; break; }
        cur = cur.parent;
      }
      const hasForLabel = node.attrs.id && labelForIds.has(node.attrs.id);
      const hasAria = Boolean(node.attrs["aria-label"] || node.attrs["aria-labelledby"]);
      if (!insideLabel && !hasForLabel && !hasAria) {
        warnings.push({
          rule: "a11y-input-label",
          element: `<${node.tag}${node.attrs.id ? ` id="${node.attrs.id}"` : ""}>`,
          message: `Form control <${node.tag}> has no associated <label>, aria-label, or aria-labelledby.`
        });
      }
    }
  });

  // 2. Sibling-order checks on zero-JS components
  walkTree(tree, (parent) => {
    const kids = parent.children;
    if (!kids.length) return;

    // 2a. Zero-JS Horizontal Tabs (.fh-ui-tabs)
    if (hasClass(parent, "fh-ui-tabs")) {
      const navIdx = kids.findIndex((c) => hasClass(c, "fh-ui-tabs-nav"));
      const contentIdx = kids.findIndex((c) => hasClass(c, "fh-ui-tabs-content"));
      const directTabInputs = [];
      kids.forEach((c, idx) => {
        if (hasClass(c, "fh-ui-css-tab-input")) directTabInputs.push({ node: c, idx });
      });

      // Detect misplaced .fh-ui-css-tab-input nested inside a child (e.g. inside .fh-ui-tabs-nav)
      const nestedTabInputs = [];
      walkTree(parent, (n) => {
        if (n !== parent && hasClass(n, "fh-ui-css-tab-input") && n.parent !== parent) {
          nestedTabInputs.push(n);
        }
      });
      if (nestedTabInputs.length > 0) {
        errors.push({
          rule: "sibling-order-tabs",
          message: `.fh-ui-css-tab-input must be a direct child of .fh-ui-tabs placed BEFORE .fh-ui-tabs-nav (found nested inside <${nestedTabInputs[0].parent.tag}>).`
        });
      }

      if (directTabInputs.length > 0) {
        if (navIdx !== -1 && directTabInputs.some((t) => t.idx > navIdx)) {
          errors.push({
            rule: "sibling-order-tabs",
            message: `.fh-ui-css-tab-input radio inputs must appear BEFORE .fh-ui-tabs-nav inside .fh-ui-tabs.`
          });
        }
        if (contentIdx !== -1 && directTabInputs.some((t) => t.idx > contentIdx)) {
          errors.push({
            rule: "sibling-order-tabs",
            message: `.fh-ui-css-tab-input radio inputs must appear BEFORE .fh-ui-tabs-content inside .fh-ui-tabs.`
          });
        }
        if (directTabInputs.length > 6) {
          errors.push({
            rule: "tabs-limit",
            message: `Zero-JS .fh-ui-tabs supports up to 6 .fh-ui-css-tab-input radios (found ${directTabInputs.length}).`
          });
        }
        for (const { node } of directTabInputs) {
          if (node.tag !== "input" || node.attrs.type !== "radio") {
            errors.push({
              rule: "tabs-input-type",
              message: `.fh-ui-css-tab-input must be an <input type="radio"> element.`
            });
          }
        }
      }
    }

    // 2b. Adjacent sibling (+) contracts: banner, drawer, dialog, toast, popup
    const adjacentPairs = [
      {
        rule: "sibling-order-banner",
        checkboxClass: "fh-ui-banner-checkbox",
        targetClass: "fh-ui-banner",
        label: ".fh-ui-banner-checkbox immediately before .fh-ui-banner"
      },
      {
        rule: "sibling-order-drawer",
        checkboxClass: "fh-ui-drawer-checkbox",
        targetClass: "fh-ui-drawer",
        label: ".fh-ui-drawer-checkbox immediately before .fh-ui-drawer"
      },
      {
        rule: "sibling-order-dialog",
        checkboxClass: "fh-ui-dialog-checkbox",
        targetClass: "fh-ui-dialog",
        label: ".fh-ui-dialog-checkbox immediately before .fh-ui-dialog"
      },
      {
        rule: "sibling-order-toast",
        checkboxClass: "fh-ui-toast-checkbox",
        targetClass: "fh-ui-toast",
        label: ".fh-ui-toast-checkbox immediately before .fh-ui-toast"
      }
    ];

    for (const pair of adjacentPairs) {
      kids.forEach((child, idx) => {
        if (hasClass(child, pair.checkboxClass)) {
          const next = kids[idx + 1];
          if (!next || !hasClass(next, pair.targetClass)) {
            errors.push({
              rule: pair.rule,
              message: `Broken zero-JS sibling order: ${pair.label} is required (uses the CSS + adjacent sibling combinator).`
            });
          }
        }
      });
    }

    // 2c. General sibling (~) contracts: css-dropdown & css-accordion
    if (hasClass(parent, "fh-ui-css-dropdown")) {
      const cbIdx = kids.findIndex((c) => hasClass(c, "fh-ui-css-dropdown-checkbox"));
      const menuIdx = kids.findIndex((c) => hasClass(c, "fh-ui-css-dropdown-menu"));
      if (cbIdx !== -1 && menuIdx !== -1 && cbIdx > menuIdx) {
        errors.push({
          rule: "sibling-order-dropdown",
          message: `.fh-ui-css-dropdown-checkbox must precede .fh-ui-css-dropdown-menu inside .fh-ui-css-dropdown.`
        });
      }
    }

    if (hasClass(parent, "fh-ui-css-accordion-item")) {
      const cbIdx = kids.findIndex((c) => hasClass(c, "fh-ui-css-accordion-checkbox"));
      const headerIdx = kids.findIndex((c) => hasClass(c, "fh-ui-css-accordion-header"));
      const contentIdx = kids.findIndex((c) => hasClass(c, "fh-ui-css-accordion-content"));
      if (cbIdx !== -1 && headerIdx !== -1 && headerIdx !== cbIdx + 1) {
        errors.push({
          rule: "sibling-order-accordion",
          message: `.fh-ui-css-accordion-checkbox must immediately precede .fh-ui-css-accordion-header.`
        });
      }
      if (cbIdx !== -1 && contentIdx !== -1 && cbIdx > contentIdx) {
        errors.push({
          rule: "sibling-order-accordion",
          message: `.fh-ui-css-accordion-checkbox must precede .fh-ui-css-accordion-content.`
        });
      }
    }
  });

  return {
    valid: errors.length === 0,
    errorCount: errors.length,
    warningCount: warnings.length,
    errors,
    warnings,
    stats: {
      elementsChecked: elementCount,
      fhClassesUsed: Array.from(usedFhClasses).sort(),
      knownFhClassCount: validClasses.size
    }
  };
}

// ============================================================================
// Tool Definitions & Handlers
// ============================================================================
const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false
};

const TOOLS = [
  {
    name: "list_components",
    description: "List FatheadUI components with their category, CSS classes, zero-JS support, and summary. Optionally filter by category.",
    inputSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          description: "Optional category filter (layout, surfaces, typography, controls, tables, forms, interactive, feedback, navigation, marketing, utilities)."
        }
      },
      additionalProperties: false
    },
    annotations: READ_ONLY_ANNOTATIONS
  },
  {
    name: "get_component",
    description: "Get the exact HTML contract (including zero-JS sibling-order requirements for tabs, drawers, dialogs, banners, dropdowns, accordions), modifiers, and accessibility notes for a FatheadUI component.",
    inputSchema: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "Component name, alias, or class (e.g. 'tabs', 'drawer', 'dialog', 'banner', 'alert', 'table', 'stepper', 'timeline', 'meter', 'form', 'button')."
        }
      },
      required: ["name"],
      additionalProperties: false
    },
    annotations: READ_ONLY_ANNOTATIONS
  },
  {
    name: "get_tokens",
    description: "Parse src/tokens.css live and return all --fh-* design tokens (dark defaults, color-mix derived tokens, light theme overrides) plus color-mix(in oklab, ...) theming guidance.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    },
    annotations: READ_ONLY_ANNOTATIONS
  },
  {
    name: "validate_html",
    description: "Validate an HTML snippet against FatheadUI: checks all .fh-ui-* classes dynamically against dist CSS, verifies zero-JS sibling-order contracts (tabs, banners, drawers, dialogs, dropdowns, accordions), flags inline style= CSP violations, and checks basic ARIA/accessibility omissions.",
    inputSchema: {
      type: "object",
      properties: {
        html: {
          type: "string",
          description: "HTML snippet to validate."
        }
      },
      required: ["html"],
      additionalProperties: false
    },
    annotations: READ_ONLY_ANNOTATIONS
  }
];

function handleToolCall(name, args = {}) {
  switch (name) {
    case "list_components": {
      const cat = typeof args.category === "string" ? args.category.trim().toLowerCase() : "";
      const categories = Array.from(new Set(COMPONENTS.map((c) => c.category)));
      const filtered = cat
        ? COMPONENTS.filter((c) => c.category.toLowerCase() === cat || c.category.toLowerCase().includes(cat))
        : COMPONENTS;
      const result = {
        version: pkg.version,
        total: filtered.length,
        availableCategories: categories,
        components: filtered.map((c) => ({
          name: c.name,
          category: c.category,
          zeroJs: c.zeroJs,
          classes: c.classes,
          summary: c.summary
        }))
      };
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }

    case "get_component": {
      if (typeof args.name !== "string" || !args.name.trim()) {
        return {
          isError: true,
          content: [{ type: "text", text: JSON.stringify({ error: "Missing required string parameter 'name'." }) }]
        };
      }
      const query = args.name.trim().toLowerCase().replace(/^\./, "");
      const stripped = query.replace(/^fh-ui-/, "");
      const match = COMPONENTS.find(
        (c) =>
          c.name === query ||
          c.name === stripped ||
          c.aliases.includes(query) ||
          c.aliases.includes(stripped) ||
          c.classes.includes(query) ||
          c.classes.includes(`fh-ui-${stripped}`)
      );
      if (!match) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: JSON.stringify({
              error: `Component "${args.name}" not found.`,
              availableComponents: COMPONENTS.map((c) => c.name)
            }, null, 2)
          }]
        };
      }
      return { content: [{ type: "text", text: JSON.stringify(match, null, 2) }] };
    }

    case "get_tokens": {
      const tokens = parseTokensLive();
      return { content: [{ type: "text", text: JSON.stringify(tokens, null, 2) }] };
    }

    case "validate_html": {
      if (typeof args.html !== "string") {
        return {
          isError: true,
          content: [{ type: "text", text: JSON.stringify({ error: "Missing required string parameter 'html'." }) }]
        };
      }
      const report = validateHtml(args.html);
      return { content: [{ type: "text", text: JSON.stringify(report, null, 2) }] };
    }

    default:
      return {
        isError: true,
        content: [{ type: "text", text: JSON.stringify({ error: `Unknown tool "${name}".` }) }]
      };
  }
}

// ============================================================================
// JSON-RPC 2.0 Stdio Transport
// ============================================================================
function sendMessage(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

function handleMessage(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return;

  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    sendMessage({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: "Parse error: invalid JSON" }
    });
    return;
  }

  const hasId = Object.prototype.hasOwnProperty.call(req, "id") && req.id !== undefined;
  const method = req.method;

  // Notifications (no id) must not receive a response
  if (!hasId) {
    return;
  }

  try {
    switch (method) {
      case "initialize": {
        const clientVersion = req.params?.protocolVersion;
        sendMessage({
          jsonrpc: "2.0",
          id: req.id,
          result: {
            protocolVersion: typeof clientVersion === "string" && clientVersion ? clientVersion : PROTOCOL_VERSION,
            capabilities: {
              tools: { listChanged: false }
            },
            serverInfo: {
              name: "fathead-ui-mcp",
              version: pkg.version
            }
          }
        });
        break;
      }

      case "ping": {
        sendMessage({ jsonrpc: "2.0", id: req.id, result: {} });
        break;
      }

      case "tools/list": {
        sendMessage({ jsonrpc: "2.0", id: req.id, result: { tools: TOOLS } });
        break;
      }

      case "tools/call": {
        const toolName = req.params?.name;
        const toolArgs = req.params?.arguments ?? {};
        const result = handleToolCall(toolName, toolArgs);
        sendMessage({ jsonrpc: "2.0", id: req.id, result });
        break;
      }

      default: {
        sendMessage({
          jsonrpc: "2.0",
          id: req.id,
          error: { code: -32601, message: `Method not found: ${method}` }
        });
      }
    }
  } catch (err) {
    sendMessage({
      jsonrpc: "2.0",
      id: req.id,
      error: { code: -32603, message: err instanceof Error ? err.message : String(err) }
    });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", handleMessage);
