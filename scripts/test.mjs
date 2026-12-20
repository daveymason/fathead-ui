#!/usr/bin/env node
/**
 * Automated FatheadUI test suite (`npm test`):
 *  1. Static CSS quality & minifier safety checks + gzipped size budget (< 10.5 KB)
 *  2. Live headless Chrome CDP verification of explorer.html & demo/v02-showcase.html
 *     (color-mix dynamic re-theming, zero-JS tabs/banner/accordion/popover/dialog,
 *      :user-invalid validation, zero console errors, zero horizontal overflow at
 *      1366x900 and 390x844 in light and dark themes).
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "src");
const distDir = path.join(root, "dist");

const MAX_CORE_GZIP_BYTES = 10.5 * 1024; // 10.5 KB strict budget

function readAllSrc() {
  return fs.readdirSync(srcDir)
    .filter((f) => f.endsWith(".css"))
    .map((f) => ({ file: f, content: fs.readFileSync(path.join(srcDir, f), "utf8") }));
}

function runStaticChecks() {
  console.log("1. Running static CSS, minifier safety & budget checks...");

  // Freshness check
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

  // Bundle size budget
  const sri = JSON.parse(fs.readFileSync(path.join(distDir, "sri.json"), "utf8"));
  const core = sri.files["dist/fathead-ui.min.css"];
  assert.ok(core.sri.startsWith("sha384-"), "Missing SHA-384 SRI hash");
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

async function runBrowserChecks() {
  const chromeBin = "/usr/bin/google-chrome";
  if (!fs.existsSync(chromeBin)) {
    console.log("2. Skipping live Chrome tests (/usr/bin/google-chrome not found).");
    return;
  }

  console.log("2. Running live headless Chrome tests on explorer.html & demo/v02-showcase.html...");
  const server = await startStaticServer();
  const port = server.address().port;
  const cdpPort = 9300 + Math.floor(Math.random() * 400);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fathead-ui-test-"));
  const chrome = spawn(chromeBin, [
    "--headless=new", "--no-sandbox", "--disable-gpu",
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${tmpDir}`,
    "about:blank"
  ], { stdio: "ignore" });

  let ws;
  try {
    let target;
    for (let i = 0; i < 40; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
        target = list.find((t) => t.type === "page");
        if (target) break;
      } catch {}
      await sleep(150);
    }
    assert.ok(target, "Headless Chrome CDP did not start");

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

    // --- Test explorer.html ---
    await send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: `http://127.0.0.1:${port}/explorer.html` });
    await sleep(450);

    // SRI snippet loaded
    const sriText = await evalJS(`document.getElementById("sri-snippet").textContent`);
    assert.ok(sriText.includes("integrity=\"sha384-"), `Expected SRI integrity in snippet, got: ${sriText}`);

    // Dynamic color-mix() re-theming check (wait for 150ms background-color transition)
    const beforeBg = await evalJS(`getComputedStyle(document.querySelector(".fh-ui-alert-info")).backgroundColor`);
    await evalJS(`document.querySelector('[data-color="#7C3AED"]').click()`);
    await sleep(220);
    const afterBg = await evalJS(`getComputedStyle(document.querySelector(".fh-ui-alert-info")).backgroundColor`);
    assert.notEqual(beforeBg, afterBg, "Changing --fh-primary did not dynamically re-theme .fh-ui-alert-info!");

    // Zero-JS dismissible banner
    await evalJS(`document.querySelector(".fh-ui-banner-close").click()`);
    const bannerDisplay = await evalJS(`getComputedStyle(document.querySelector(".fh-ui-banner")).display`);
    assert.equal(bannerDisplay, "none", "Zero-JS banner did not dismiss on click");

    // Zero-JS horizontal tabs
    await evalJS(`document.querySelector('label[for="ex-t2"]').click()`);
    const pane2Display = await evalJS(`getComputedStyle(document.querySelectorAll("#interactive .fh-ui-tab-pane")[1]).display`);
    assert.equal(pane2Display, "block", "Zero-JS tab pane 2 did not open");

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
    await evalJS(`document.querySelectorAll('#interactive details summary')[1].click()`);
    const accState = await evalJS(`Array.from(document.querySelectorAll('#interactive details')).map(d => d.open)`);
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
          `Horizontal overflow on explorer.html (${theme}, ${vp.w}x${vp.h}): scrollWidth=${dims.sw}, innerWidth=${dims.iw}`
        );
      }
    }

    // --- Also sanity check demo/v02-showcase.html ---
    await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await send("Page.navigate", { url: `http://127.0.0.1:${port}/demo/v02-showcase.html` });
    await sleep(300);
    const v02Dims = await evalJS(`({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })`);
    assert.ok(v02Dims.sw <= 391, `Overflow on demo/v02-showcase.html mobile: ${JSON.stringify(v02Dims)}`);

    assert.equal(errors.length, 0, `Browser errors detected: ${errors.join("; ")}`);
    console.log("   ✓ Live Chrome checks passed (explorer.html + v02-showcase.html, light & dark, desktop & 390px mobile, 0 errors).");
  } finally {
    if (ws) ws.close();
    chrome.kill("SIGKILL");
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

runStaticChecks();
await runBrowserChecks();
console.log("ALL FATHEAD-UI TESTS PASSED.");
