#!/usr/bin/env node
/**
 * Automated FatheadUI test suite (`npm test`):
 *  1. Static CSS quality, doc sync, minifier safety & gzipped size budget (< 10.5 KB)
 *  2. Live headless Chrome CDP verification of explorer.html & demo/v02-showcase.html:
 *     - Automated WCAG 2.1 AA contrast audit (canvas RGBA sampler resolving oklab/color-mix)
 *       across BOTH Light and Dark themes
 *     - Live :user-invalid form validation interaction test
 *     - Live anchored popover click test (popovertarget="anchored-actions")
 *     - Dynamic color-mix() re-theming, zero-JS tabs/banner/accordion/popover/dialog,
 *       zero console errors, zero horizontal overflow at 1366x900 and 390x844
 *  3. Stdio JSON-RPC 2.0 integration tests for `fathead-ui-mcp` (mcp/server.mjs)
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import readline from "node:readline";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const srcDir = path.join(root, "src");
const distDir = path.join(root, "dist");

const MAX_CORE_GZIP_BYTES = 10.5 * 1024; // 10.5 KB strict budget

function readAllSrc() {
  return fs.readdirSync(srcDir)
    .filter((f) => f.endsWith(".css"))
    .map((f) => ({ file: f, content: fs.readFileSync(path.join(srcDir, f), "utf8") }));
}

function runStaticChecks() {
  console.log("1. Running static CSS, doc sync, minifier safety & budget checks...");

  // Freshness check (CSS dist + synced docs)
  execFileSync(process.execPath, [path.join(root, "scripts/build.mjs"), "--check"], { stdio: "inherit" });

  const sources = readAllSrc();
  let backdropCount = 0;
  for (const { file, content } of sources) {
    assert.ok(!/--fh-[a-z-]+-rgb/.test(content), `${file} still contains legacy *-rgb token`);
    assert.ok(!/transition\s*:\s*all\b/i.test(content), `${file} contains forbidden 'transition: all'`);
    const matches = content.match(/backdrop-filter\s*:/g);
    if (matches) backdropCount += matches.length;
  }
  assert.ok(backdropCount <= 8, `Too many backdrop-filter rules (${backdropCount} > 8)`);

  // Minifier safety checks on real dist/fathead-ui.min.css
  const minCss = fs.readFileSync(path.join(distDir, "fathead-ui.min.css"), "utf8");
  assert.ok(!/\)\d+%/.test(minCss), "Minifier mangled color-mix() percentage after closing paren!");
  assert.ok(!/var\([^)]+\)var\(/.test(minCss), "Minifier concatenated adjacent var() tokens!");
  assert.ok(minCss.includes("color-mix(in oklab,var(--fh-primary) 9%,transparent)"), "Expected color-mix(in oklab, ...) in minified output");
  assert.ok(minCss.includes("@supports (position-area:block-end)"), "Expected @supports (position-area) preserved");
  assert.ok(minCss.includes("@container (max-width:440px)"), "Expected @container query preserved");
  assert.ok(minCss.includes("@starting-style{"), "Expected @starting-style preserved");
  assert.ok(!minCss.includes(":is(.fh-ui-alert-info,.fh-ui-alert.info):is("), "Minifier stripped descendant space before :is()!");
  for (const cls of [".fh-ui-compact", ".fh-ui-stat-delta", ".fh-ui-dot", ".fh-ui-board", ".fh-ui-toolbar", "@media print"]) {
    assert.ok(minCss.includes(cls), `Missing v0.7.0 primitive in dist/fathead-ui.min.css: ${cls}`);
  }

  // Bundle size budget
  const sri = JSON.parse(fs.readFileSync(path.join(distDir, "sri.json"), "utf8"));
  const core = sri.files["dist/fathead-ui.min.css"];
  assert.ok(core.sri.startsWith("sha384-"), "Missing SHA-384 SRI hash");
  assert.ok(sri.files["dist/themes/cyberdog.min.css"]?.sri?.startsWith("sha384-"), "Missing Cyberdog theme SRI hash");
  assert.ok(
    core.gzipBytes <= MAX_CORE_GZIP_BYTES,
    `Core gzipped bundle (${(core.gzipBytes / 1024).toFixed(2)} KB) exceeds 10.50 KB budget!`
  );

  console.log(
    `   ✓ Static & budget checks passed: ${(core.gzipBytes / 1024).toFixed(2)} KB gzip (< 10.50 KB), ` +
    `${backdropCount} backdrop-filter rules, 0 *-rgb vars, 0 transition:all.`
  );
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml"
};

function startStaticServer() {
  const server = http.createServer((req, res) => {
    const clean = (req.url || "/").split("?")[0].replace(/^\/+/, "") || "explorer.html";
    const full = path.resolve(root, clean);
    if (!full.startsWith(root) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(full)] || "application/octet-stream" });
    fs.createReadStream(full).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const WCAG_AUDIT_EXPR = `(() => {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  function sampleRGBA(cssColor) {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = cssColor;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  }

  function composite(fg, bg) {
    const a = fg[3];
    return [
      fg[0] * a + bg[0] * (1 - a),
      fg[1] * a + bg[1] * (1 - a),
      fg[2] * a + bg[2] * (1 - a),
      1
    ];
  }

  function effectiveBackground(el) {
    const layers = [];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const bg = sampleRGBA(getComputedStyle(cur).backgroundColor);
      if (bg[3] > 0) layers.push(bg);
      cur = cur.parentElement;
    }
    let out = [255, 255, 255, 1];
    for (let i = layers.length - 1; i >= 0; i--) {
      out = composite(layers[i], out);
    }
    return out;
  }

  function relativeLuminance([r, g, b]) {
    const lin = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  }

  function contrastRatio(fg, bg) {
    const l1 = relativeLuminance(composite(fg, bg));
    const l2 = relativeLuminance(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  const targets = [
    ["body text", "body"],
    ["secondary text (.fh-ui-text-muted)", ".fh-ui-text-muted"],
    ["form label (.fh-ui-form-label)", ".fh-ui-form-label"],
    ["table header (.fh-ui-table th)", ".fh-ui-table th"],
    ["alert title (.fh-ui-alert-title)", ".fh-ui-alert-title"],
    ["alert text (.fh-ui-alert-text)", ".fh-ui-alert-text"],
    ["primary button", "#controls .fh-ui-button:not(.secondary):not(.success):not(.error):not(.ghost):not(:disabled)"],
    ["secondary button", "#controls .fh-ui-button.secondary"],
    ["success button", "#controls .fh-ui-button.success"],
    ["error button", "#controls .fh-ui-button.error"],
    ["ghost button", "#controls .fh-ui-button.ghost"],
    ["primary badge", ".fh-ui-badge.primary"],
    ["success badge", ".fh-ui-badge.success"],
    ["critical badge", ".fh-ui-badge-critical"],
    ["high badge", ".fh-ui-badge-high"],
    ["stat value primary", ".fh-ui-stat-value.fh-ui-text-primary"],
    ["stat value success", ".fh-ui-stat-value.fh-ui-text-success"],
    ["stat label", ".fh-ui-stat-label"],
    ["banner text", ".fh-ui-banner"]
  ];

  return targets.map(([name, selector]) => {
    const el = document.querySelector(selector);
    if (!el) return { name, selector, missing: true };
    const cs = getComputedStyle(el);
    const fg = sampleRGBA(cs.color);
    const bg = effectiveBackground(el);
    const ratio = contrastRatio(fg, bg);
    const fontSize = parseFloat(cs.fontSize);
    const fontWeight = parseInt(cs.fontWeight, 10) || 400;
    const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
    const min = isLarge ? 3.0 : 4.5;
    return { name, ratio: Number(ratio.toFixed(2)), min, isLarge, pass: ratio >= min };
  });
})()`;

async function runBrowserChecks() {
  const chromeBin = process.env.CHROME_PATH || "/usr/bin/google-chrome";
  if (!fs.existsSync(chromeBin)) {
    console.log(`2. Skipping live Chrome tests (${chromeBin} not found).`);
    return;
  }

  console.log("2. Running live headless Chrome WCAG AA, A11y & interactive tests...");
  const server = await startStaticServer();
  const port = server.address().port;
  const cdpPort = 9300 + Math.floor(Math.random() * 400);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fathead-ui-test-"));
  const chromeArgs = [
    "--headless=new", "--no-sandbox", "--disable-setuid-sandbox",
    "--disable-gpu", "--disable-dev-shm-usage",
    "--no-first-run", "--no-default-browser-check",
    "--remote-debugging-address=127.0.0.1",
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${tmpDir}`,
    "about:blank"
  ];
  const chromeErr = [];
  const chrome = spawn(chromeBin, chromeArgs, { stdio: [ "ignore", "ignore", "pipe" ] });
  chrome.stderr.on("data", (chunk) => chromeErr.push(chunk.toString("utf8")));

  let ws;
  try {
    let target;
    for (let i = 0; i < 80; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
        target = list.find((t) => t.type === "page");
        if (target) break;
      } catch {}
      await sleep(150);
    }
    assert.ok(target, `Headless Chrome CDP did not start. stderr: ${chromeErr.join("").slice(0, 600)}`);

    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });

    let nextId = 1;
    const pending = new Map();
    const errors = [];
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
      } else if (msg.method === "Runtime.exceptionThrown") {
        errors.push("Exception: " + JSON.stringify(msg.params.exceptionDetails));
      } else if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
        errors.push("ConsoleError: " + JSON.stringify(msg.params.args));
      }
    };
    const send = (method, params = {}) => new Promise((res, rej) => {
      const id = nextId++;
      pending.set(id, { res, rej });
      ws.send(JSON.stringify({ id, method, params }));
    });
    const evalJS = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
      return r.result.value;
    };

    await send("Page.enable");
    await send("Runtime.enable");

    // --- Test components.html ---
    await send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: `http://127.0.0.1:${port}/components.html` });
    await sleep(450);

    // Wait for live fetch("./dist/sri.json") to populate #sri-snippet (up to 3s)
    let sriText = "";
    for (let i = 0; i < 30; i++) {
      sriText = await evalJS(`document.getElementById("sri-snippet")?.textContent || ""`);
      if (sriText.includes('integrity="sha384-')) break;
      await sleep(100);
    }
    assert.ok(sriText.includes('integrity="sha384-'), `Expected SRI integrity in snippet, got: ${sriText}`);

    // Automated WCAG 2.1 AA Contrast Audit across BOTH Light & Dark modes
    const contrastSummary = {};
    for (const theme of ["light", "dark"]) {
      await evalJS(`document.body.setAttribute("data-theme", "${theme}")`);
      await sleep(320); // allow theme transition (250ms) to settle
      const results = await evalJS(WCAG_AUDIT_EXPR);
      const failures = [];
      let minRatio = Infinity;
      for (const r of results) {
        assert.ok(!r.missing, `WCAG contrast target missing in ${theme} mode: ${r.name} (${r.selector})`);
        if (r.ratio < minRatio) minRatio = r.ratio;
        if (!r.pass) {
          failures.push(`${r.name}: ${r.ratio}:1 < ${r.min}:1`);
        }
      }
      assert.equal(
        failures.length,
        0,
        `WCAG AA contrast failures in ${theme} mode:\n  - ${failures.join("\n  - ")}`
      );
      contrastSummary[theme] = { count: results.length, minRatio };
    }
    await evalJS(`document.body.setAttribute("data-theme", "light")`);
    await sleep(280);
    console.log(
      `   ✓ WCAG 2.1 AA contrast passed: Light (${contrastSummary.light.count}/${contrastSummary.light.count}, min ${contrastSummary.light.minRatio}:1), ` +
      `Dark (${contrastSummary.dark.count}/${contrastSummary.dark.count}, min ${contrastSummary.dark.minRatio}:1).`
    );

    // Automated WCAG 2.1 AA Contrast Audit for official Cyberdog Obsidian & Gold theme
    await evalJS(`new Promise((resolve, reject) => {
      const link = document.createElement("link");
      link.id = "cyberdog-test-theme";
      link.rel = "stylesheet";
      link.href = "dist/themes/cyberdog.min.css";
      link.onload = resolve;
      link.onerror = reject;
      document.head.appendChild(link);
    })`);
    const cyberdogSummary = {};
    for (const theme of ["light", "dark"]) {
      await evalJS(`document.body.setAttribute("data-theme", "${theme}")`);
      await sleep(320);
      const results = await evalJS(WCAG_AUDIT_EXPR);
      const failures = [];
      let minRatio = Infinity;
      for (const r of results) {
        if (r.ratio < minRatio) minRatio = r.ratio;
        if (!r.pass) failures.push(`${r.name}: ${r.ratio}:1 < ${r.min}:1`);
      }
      assert.equal(failures.length, 0, `Cyberdog theme WCAG AA failures in ${theme} mode:\n  - ${failures.join("\n  - ")}`);
      cyberdogSummary[theme] = { count: results.length, minRatio };
    }
    await evalJS(`document.getElementById("cyberdog-test-theme")?.remove(); document.body.setAttribute("data-theme", "light");`);
    await sleep(280);
    console.log(
      `   ✓ Cyberdog theme WCAG 2.1 AA contrast passed: Light (${cyberdogSummary.light.count}/${cyberdogSummary.light.count}, min ${cyberdogSummary.light.minRatio}:1), ` +
      `Dark (${cyberdogSummary.dark.count}/${cyberdogSummary.dark.count}, min ${cyberdogSummary.dark.minRatio}:1).`
    );

    // Dynamic color-mix() re-theming check (wait for 150ms background-color transition)
    const beforeBg = await evalJS(`getComputedStyle(document.querySelector(".fh-ui-alert-info")).backgroundColor`);
    await evalJS(`document.querySelector('[data-color="#7C3AED"]').click()`);
    await sleep(220);
    const afterBg = await evalJS(`getComputedStyle(document.querySelector(".fh-ui-alert-info")).backgroundColor`);
    assert.notEqual(beforeBg, afterBg, "Changing --fh-primary did not dynamically re-theme .fh-ui-alert-info!");

    // Live :user-invalid interaction test (#ex-email -> invalid input -> blur -> .fh-ui-form-error visible)
    const errDisplayBefore = await evalJS(`getComputedStyle(document.querySelector("#forms .fh-ui-form-error")).display`);
    assert.equal(errDisplayBefore, "none", ".fh-ui-form-error should be hidden before user interaction");
    await evalJS(`document.getElementById("ex-email").focus()`);
    await send("Input.insertText", { text: "not-an-email" });
    await evalJS(`document.getElementById("ex-email").blur()`);
    await sleep(60);
    const invalidState = await evalJS(`({
      matchesUserInvalid: document.getElementById("ex-email").matches(":user-invalid"),
      errorDisplay: getComputedStyle(document.querySelector("#forms .fh-ui-form-error")).display
    })`);
    assert.equal(invalidState.matchesUserInvalid, true, "#ex-email did not match :user-invalid after typing invalid email & blurring");
    assert.equal(invalidState.errorDisplay, "block", ".fh-ui-form-error did not display on :user-invalid");

    // Verify valid email clears :user-invalid and hides .fh-ui-form-error
    await evalJS(`(() => { const el = document.getElementById("ex-email"); el.focus(); el.select(); })()`);
    await send("Input.insertText", { text: "security@company.eu" });
    await evalJS(`document.getElementById("ex-email").blur()`);
    await sleep(60);
    const validState = await evalJS(`({
      matchesUserValid: document.getElementById("ex-email").matches(":user-valid"),
      errorDisplay: getComputedStyle(document.querySelector("#forms .fh-ui-form-error")).display
    })`);
    assert.equal(validState.matchesUserValid, true, "#ex-email did not match :user-valid after valid email");
    assert.equal(validState.errorDisplay, "none", ".fh-ui-form-error remained visible after entering valid email");

    // Zero-JS dismissible banner
    await evalJS(`document.querySelector(".fh-ui-banner-close").click()`);
    const bannerDisplay = await evalJS(`getComputedStyle(document.querySelector(".fh-ui-banner")).display`);
    assert.equal(bannerDisplay, "none", "Zero-JS banner did not dismiss on click");

    // Zero-JS horizontal tabs
    await evalJS(`document.querySelector('label[for="ex-t2"]').click()`);
    const pane2Display = await evalJS(`getComputedStyle(document.querySelectorAll("#interactive .fh-ui-tab-pane")[1]).display`);
    assert.equal(pane2Display, "block", "Zero-JS tab pane 2 did not open");

    // Live anchored popover click test (popovertarget="anchored-actions")
    await evalJS(`document.querySelector('[popovertarget="anchored-actions"]').click()`);
    await sleep(180);
    const popoverOpen = await evalJS(`(() => {
      const pop = document.getElementById("anchored-actions");
      const r = pop.getBoundingClientRect();
      return { open: pop.matches(":popover-open"), width: r.width, height: r.height };
    })()`);
    assert.equal(popoverOpen.open, true, "Anchored popover #anchored-actions did not open on click");
    assert.ok(popoverOpen.width > 0 && popoverOpen.height > 0, `Anchored popover has zero dimensions: ${JSON.stringify(popoverOpen)}`);
    await evalJS(`document.querySelector('#anchored-actions .fh-ui-dropdown-item').click()`);
    await sleep(100);
    assert.equal(
      await evalJS(`document.getElementById("anchored-actions").matches(":popover-open")`),
      false,
      "Anchored popover #anchored-actions did not close when clicking action item"
    );

    // Native <dialog> open & close
    await evalJS(`document.getElementById("open-dialog-btn").click()`);
    assert.equal(await evalJS(`document.getElementById("ex-dialog").open`), true, "Native dialog did not open");
    await evalJS(`document.getElementById("close-dialog-btn").click()`);
    assert.equal(await evalJS(`document.getElementById("ex-dialog").open`), false, "Native dialog did not close");

    // Native popover="manual" toast
    await evalJS(`document.querySelector('[popovertarget="ex-toast"][popovertargetaction="show"]').click()`);
    assert.equal(await evalJS(`document.getElementById("ex-toast").matches(":popover-open")`), true, "Manual popover toast did not open");
    await evalJS(`document.querySelector('[popovertarget="ex-toast"][popovertargetaction="hide"]').click()`);

    // Native exclusive <details name="ex-acc"> accordion
    await evalJS(`document.querySelector('label[for="ex-t1"]').click()`);
    await evalJS(`document.querySelectorAll('#interactive details[name="ex-acc"] summary')[1].click()`);
    const accState = await evalJS(`Array.from(document.querySelectorAll('#interactive details[name="ex-acc"]')).map(d => d.open)`);
    assert.deepEqual(accState, [false, true], `Exclusive <details name> accordion failed: ${JSON.stringify(accState)}`);

    // Desktop + Mobile overflow checks in Light & Dark themes
    for (const theme of ["light", "dark"]) {
      await evalJS(`document.body.setAttribute("data-theme", "${theme}")`);
      for (const vp of [{ w: 1366, h: 900, m: false }, { w: 390, h: 844, m: true }]) {
        await send("Emulation.setDeviceMetricsOverride", { width: vp.w, height: vp.h, deviceScaleFactor: vp.m ? 2 : 1, mobile: vp.m });
        await sleep(80);
        const dims = await evalJS(`({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })`);
        assert.ok(
          dims.sw <= vp.w + 1,
          `Horizontal overflow on components.html (${theme}, ${vp.w}x${vp.h}): scrollWidth=${dims.sw}, innerWidth=${dims.iw}`
        );
      }
    }

    // --- Test index.html (container width + dismissible toast & loader) ---
    await send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: `http://127.0.0.1:${port}/index.html` });
    await sleep(350);

    const containerWidths = await evalJS(`Array.from(document.querySelectorAll(".fh-ui-container")).map(el => Math.round(el.getBoundingClientRect().width))`);
    assert.ok(containerWidths.length >= 2, `Expected containers on index.html, got ${JSON.stringify(containerWidths)}`);
    for (const w of containerWidths) {
      assert.ok(w >= 700, `Container on index.html collapsed to ${w}px! Expected >= 700px.`);
    }

    // Toast opens & dismisses cleanly via X button
    await evalJS(`document.querySelector('label[for="demo-toast-checkbox"]').click()`);
    assert.equal(await evalJS(`document.getElementById("demo-toast-checkbox").checked`), true, "Toast checkbox did not open");
    await evalJS(`document.querySelector('#demo-toast label[for="demo-toast-checkbox"]').click()`);
    assert.equal(await evalJS(`document.getElementById("demo-toast-checkbox").checked`), false, "Toast did not dismiss on X click");

    // Loader overlay opens & dismisses cleanly via Dismiss button
    await evalJS(`document.querySelector('label[for="loader-overlay-checkbox"]').click()`);
    assert.equal(await evalJS(`getComputedStyle(document.getElementById("fh-ui-loader-overlay")).display`), "flex", "Loader overlay did not open");
    await evalJS(`document.querySelector('#fh-ui-loader-overlay .fh-ui-button').click()`);
    assert.equal(await evalJS(`getComputedStyle(document.getElementById("fh-ui-loader-overlay")).display`), "none", "Loader overlay did not dismiss");

    const navRight = await evalJS(`Math.round(document.querySelector(".site-links").getBoundingClientRect().right)`);
    assert.ok(navRight <= 1366, `index.html navbar links clipped off-screen: right=${navRight}`);

    // --- Test documentation.html ---
    await send("Page.navigate", { url: `http://127.0.0.1:${port}/documentation.html` });
    await sleep(300);
    const docCardW = await evalJS(`Math.round(document.querySelector("#getting-started").getBoundingClientRect().width)`);
    assert.ok(docCardW >= 500, `documentation.html card collapsed to ${docCardW}px!`);

    // --- Also sanity check demo/v02-showcase.html ---
    await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await send("Page.navigate", { url: `http://127.0.0.1:${port}/demo/v02-showcase.html` });
    await sleep(300);
    const v02Dims = await evalJS(`({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })`);
    assert.ok(v02Dims.sw <= 391, `Overflow on demo/v02-showcase.html mobile: ${JSON.stringify(v02Dims)}`);

    assert.equal(errors.length, 0, `Browser errors detected: ${errors.join("; ")}`);
    console.log("   ✓ Live Chrome checks passed (:user-invalid, anchored popover, tabs/banner/dialog/accordion, overflow, 0 errors).");
  } finally {
    if (ws) ws.close();
    const exited = new Promise((resolve) => {
      if (chrome.exitCode !== null) resolve();
      else chrome.once("exit", resolve);
    });
    chrome.kill("SIGKILL");
    await Promise.race([exited, sleep(1500)]);
    server.close();
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 60 });
    } catch {}
  }
}

async function runMcpTests() {
  console.log("3. Running stdio MCP integration tests on mcp/server.mjs...");
  const serverPath = path.join(root, "mcp", "server.mjs");
  assert.ok(fs.existsSync(serverPath), "mcp/server.mjs does not exist");

  const proc = spawn(process.execPath, [serverPath], { stdio: ["pipe", "pipe", "pipe"] });
  let stderrBuf = "";
  proc.stderr.on("data", (chunk) => { stderrBuf += chunk.toString(); });

  const rl = readline.createInterface({ input: proc.stdout });
  const pending = new Map();
  const unexpected = [];

  rl.on("line", (line) => {
    const msg = JSON.parse(line);
    if (msg.id !== undefined && pending.has(msg.id)) {
      const { resolve } = pending.get(msg.id);
      pending.delete(msg.id);
      resolve(msg);
    } else {
      unexpected.push(msg);
    }
  });

  let reqId = 1;
  const rpc = (method, params = {}) => new Promise((resolve, reject) => {
    const id = reqId++;
    const timer = setTimeout(() => reject(new Error(`MCP timeout waiting for ${method}`)), 5000);
    pending.set(id, {
      resolve: (msg) => { clearTimeout(timer); resolve(msg); }
    });
    proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });

  const notify = (method, params = {}) => {
    proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", method, params }) + "\n");
  };

  try {
    // 1. initialize
    const init = await rpc("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "fathead-ui-test", version: "1.0.0" }
    });
    assert.equal(init.jsonrpc, "2.0");
    assert.equal(init.result.serverInfo.name, "fathead-ui-mcp");
    assert.equal(init.result.serverInfo.version, pkg.version);
    assert.ok(init.result.capabilities.tools, "Expected tools capability");

    // 2. notifications/initialized (must not return a response) + ping
    notify("notifications/initialized");
    const ping = await rpc("ping");
    assert.deepEqual(ping.result, {});
    assert.equal(unexpected.length, 0, `Unexpected responses to notification: ${JSON.stringify(unexpected)}`);

    // 3. tools/list
    const listResp = await rpc("tools/list");
    const toolNames = listResp.result.tools.map((t) => t.name).sort();
    assert.deepEqual(toolNames, ["get_component", "get_tokens", "list_components", "validate_html"]);
    for (const tool of listResp.result.tools) {
      assert.equal(tool.annotations?.readOnlyHint, true, `Tool ${tool.name} should be read-only`);
    }

    // 4. list_components (unfiltered + filtered)
    const allCompsResp = await rpc("tools/call", { name: "list_components", arguments: {} });
    const allComps = JSON.parse(allCompsResp.result.content[0].text);
    assert.ok(allComps.total >= 15, `Expected >= 15 components, got ${allComps.total}`);
    const interactiveResp = await rpc("tools/call", { name: "list_components", arguments: { category: "interactive" } });
    const interactive = JSON.parse(interactiveResp.result.content[0].text);
    assert.ok(interactive.total >= 4, "Expected >= 4 interactive components");
    assert.ok(interactive.components.every((c) => c.category === "interactive"));

    // 5. get_component
    for (const name of ["tabs", "drawer", "banner", "dialog"]) {
      const resp = await rpc("tools/call", { name: "get_component", arguments: { name } });
      assert.ok(!resp.result.isError, `get_component(${name}) returned error`);
      const comp = JSON.parse(resp.result.content[0].text);
      assert.equal(comp.name, name);
      assert.ok(comp.html.includes("fh-ui-"), `Expected HTML contract for ${name}`);
      assert.ok(comp.siblingOrderRequirements.length > 0, `Expected sibling order notes for ${name}`);
    }
    const missingComp = await rpc("tools/call", { name: "get_component", arguments: { name: "nonexistent-xyz" } });
    assert.equal(missingComp.result.isError, true, "Expected isError=true for unknown component");

    // 6. get_tokens
    const tokensResp = await rpc("tools/call", { name: "get_tokens", arguments: {} });
    const tokens = JSON.parse(tokensResp.result.content[0].text);
    assert.ok(tokens.tokens.darkDefaults.some((t) => t.name === "--fh-primary"), "Missing --fh-primary token");
    assert.ok(tokens.tokens.derivedColorMix.some((t) => t.name === "--fh-primary-text" && t.value.includes("color-mix(in oklab")), "Missing color-mix derived token");
    assert.ok(tokens.tokens.lightTheme.some((t) => t.name === "--fh-background"), "Missing light theme --fh-background");
    assert.ok(tokens.themingGuidance.colorMixTheming.includes("color-mix(in oklab"), "Missing color-mix guidance");

    // 7. validate_html — valid snippet
    const validHtml = `
      <input type="checkbox" id="b1" class="fh-ui-banner-checkbox" />
      <div class="fh-ui-banner" role="region" aria-label="Notice">
        <span>Updated</span>
        <label for="b1" class="fh-ui-banner-close" aria-label="Dismiss">✕</label>
      </div>
      <div class="fh-ui-tabs">
        <input type="radio" name="t" id="t1" class="fh-ui-css-tab-input" checked />
        <input type="radio" name="t" id="t2" class="fh-ui-css-tab-input" />
        <div class="fh-ui-tabs-nav" role="tablist">
          <label for="t1" class="fh-ui-tab-item">One</label>
          <label for="t2" class="fh-ui-tab-item">Two</label>
        </div>
        <div class="fh-ui-tabs-content">
          <div class="fh-ui-tab-pane">Pane 1</div>
          <div class="fh-ui-tab-pane">Pane 2</div>
        </div>
      </div>
      <dialog class="fh-ui-dialog" aria-labelledby="dlg-h"><h3 id="dlg-h">Title</h3></dialog>
    `;
    const validReportResp = await rpc("tools/call", { name: "validate_html", arguments: { html: validHtml } });
    const validReport = JSON.parse(validReportResp.result.content[0].text);
    assert.equal(validReport.valid, true, `Valid HTML failed validation: ${JSON.stringify(validReport)}`);
    assert.equal(validReport.errorCount, 0);
    assert.equal(validReport.warningCount, 0);
    assert.ok(validReport.stats.knownFhClassCount > 100, "Expected > 100 dynamically extracted .fh-ui-* classes");

    // 8. validate_html — broken snippet
    const brokenHtml = `
      <div class="fh-ui-bogus-widget" style="color:red">Bad</div>
      <div class="fh-ui-banner"><span>Wrong order</span></div>
      <input type="checkbox" id="b2" class="fh-ui-banner-checkbox" />
      <div class="fh-ui-drawer"><div class="fh-ui-drawer-panel">Wrong order</div></div>
      <input type="checkbox" id="d2" class="fh-ui-drawer-checkbox" />
      <div class="fh-ui-tabs">
        <div class="fh-ui-tabs-nav"><label for="bt1" class="fh-ui-tab-item">Bad</label></div>
        <input type="radio" name="bt" id="bt1" class="fh-ui-css-tab-input" checked />
        <div class="fh-ui-tabs-content"><div class="fh-ui-tab-pane">Pane</div></div>
      </div>
      <dialog class="fh-ui-dialog"><p>Missing label</p></dialog>
    `;
    const brokenReportResp = await rpc("tools/call", { name: "validate_html", arguments: { html: brokenHtml } });
    const brokenReport = JSON.parse(brokenReportResp.result.content[0].text);
    assert.equal(brokenReport.valid, false, "Broken HTML should fail validation");
    const errRules = new Set(brokenReport.errors.map((e) => e.rule));
    const warnRules = new Set(brokenReport.warnings.map((w) => w.rule));
    assert.ok(errRules.has("unknown-class"), `Expected unknown-class error, got: ${[...errRules]}`);
    assert.ok(errRules.has("sibling-order-banner"), `Expected sibling-order-banner error, got: ${[...errRules]}`);
    assert.ok(errRules.has("sibling-order-drawer"), `Expected sibling-order-drawer error, got: ${[...errRules]}`);
    assert.ok(errRules.has("sibling-order-tabs"), `Expected sibling-order-tabs error, got: ${[...errRules]}`);
    assert.ok(warnRules.has("csp-inline-style"), `Expected csp-inline-style warning, got: ${[...warnRules]}`);
    assert.ok(warnRules.has("a11y-dialog-label"), `Expected a11y-dialog-label warning, got: ${[...warnRules]}`);
    assert.ok(warnRules.has("a11y-tablist-role"), `Expected a11y-tablist-role warning, got: ${[...warnRules]}`);

    assert.equal(stderrBuf, "", `Unexpected MCP stderr output: ${stderrBuf}`);
    console.log(
      `   ✓ MCP integration tests passed (initialize, ping, tools/list, all 4 tools, ${validReport.stats.knownFhClassCount} live classes validated).`
    );
  } finally {
    proc.stdin.end();
    rl.close();
    proc.kill();
  }
}

runStaticChecks();
await runBrowserChecks();
await runMcpTests();
console.log("ALL FATHEAD-UI TESTS PASSED.");
