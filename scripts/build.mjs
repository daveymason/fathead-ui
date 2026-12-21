#!/usr/bin/env node
/**
 * Zero-dependency build & packaging script for FatheadUI.
 *
 * - Resolves @import statements from src/index.css in deterministic @layer order
 * - Writes dist/fathead-ui.css (readable) and dist/fathead-ui.min.css (minified)
 * - Writes dist/marketing.css and dist/marketing.min.css (optional add-on)
 * - Syncs dist/fathead-ui.css -> ./fathead-ui.css for GitHub Pages backward compat
 * - Computes raw, minified, and gzipped byte sizes + SHA-384 SRI hashes in dist/sri.json
 * - Auto-syncs version, core gzip size, marketing gzip size & SHA-384 SRI in
 *   README.md and available-html-elements.md
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const srcDir = path.join(root, "src");
const themesDir = path.join(root, "themes");
const distDir = path.join(root, "dist");
const distThemesDir = path.join(distDir, "themes");

fs.mkdirSync(distThemesDir, { recursive: true });

function bundleEntry(entryPath) {
  const dir = path.dirname(entryPath);
  const raw = fs.readFileSync(entryPath, "utf8");
  return raw.replace(/@import\s+["']([^"']+)["']\s*;/g, (_, relPath) => {
    const target = path.resolve(dir, relPath);
    const content = fs.readFileSync(target, "utf8").trim();
    return `/* --- ${relPath} --- */\n${content}\n`;
  });
}

function minifyCss(css) {
  const banner = `/*! FatheadUI v${pkg.version} | MIT */\n`;
  const body = css
    // Strip /* ... */ comments
    .replace(/\/\*[\s\S]*?\*\//g, "")
    // Collapse whitespace runs to a single space
    .replace(/\s+/g, " ")
    // Safely tighten spaces around delimiters without breaking descendant `:is()` / `:where()` / `:hover`
    .replace(/\s*([{};,>~])\s*/g, "$1")
    .replace(/:\s+/g, ":")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .replace(/;}/g, "}")
    // Safe micro-optimizations: leading zero on decimals, 6-hex repeat shorthands, unitless zero
    .replace(/([:\s,(])0(\.\d+)/g, "$1$2")
    .replace(/#([0-9a-fA-F])\1([0-9a-fA-F])\2([0-9a-fA-F])\3\b/g, "#$1$2$3")
    .replace(/([:\s,])0(?:px|rem|em)\b/g, "$10")
    // Merge adjacent identical @layer components blocks
    .replace(/\}@layer components\{/g, "")
    // Restore required spaces after at-rule and logical keywords
    .replace(/@(media|supports|container|layer)\(/g, "@$1 (")
    .replace(/\b(and|or|not)\(/g, "$1 (")
    .replace(/\)(and|or)\b/g, ") $1")
    .trim();
  return banner + body + "\n";
}

function statsFor(buf) {
  const gz = zlib.gzipSync(buf, { level: 9 });
  const hash = crypto.createHash("sha384").update(buf).digest("base64");
  return {
    bytes: buf.length,
    gzipBytes: gz.length,
    sri: `sha384-${hash}`
  };
}

const kb = (n) => `${(n / 1024).toFixed(2)} KB`;

function syncDocContent(raw, { version, coreGzip, marketingGzip, coreSri }) {
  const cdnSnippet = [
    "<!-- fh:cdn-snippet:start -->",
    "```html",
    "<link",
    '  rel="stylesheet"',
    `  href="https://cdn.jsdelivr.net/gh/daveymason/fathead-ui@v${version}/dist/fathead-ui.min.css"`,
    `  integrity="${coreSri}"`,
    '  crossorigin="anonymous"',
    "/>",
    "```",
    "<!-- fh:cdn-snippet:end -->"
  ].join("\n");

  return raw
    .replace(/<!-- fh:version -->[\s\S]*?<!-- \/fh:version -->/g, `<!-- fh:version -->${version}<!-- /fh:version -->`)
    .replace(/<!-- fh:core-gzip -->[\s\S]*?<!-- \/fh:core-gzip -->/g, `<!-- fh:core-gzip -->${coreGzip}<!-- /fh:core-gzip -->`)
    .replace(/<!-- fh:marketing-gzip -->[\s\S]*?<!-- \/fh:marketing-gzip -->/g, `<!-- fh:marketing-gzip -->${marketingGzip}<!-- /fh:marketing-gzip -->`)
    .replace(/<!-- fh:core-sri -->[\s\S]*?<!-- \/fh:core-sri -->/g, `<!-- fh:core-sri -->\`${coreSri}\`<!-- /fh:core-sri -->`)
    .replace(/<!-- fh:cdn-snippet:start -->[\s\S]*?<!-- fh:cdn-snippet:end -->/g, cdnSnippet);
}

const header = `/*!\n * FatheadUI v${pkg.version}\n * Minimalist CSS-First Design Kit — Golden Ratio, Refined Surfaces, Zero JS Required\n * https://github.com/daveymason/fathead-ui | MIT License\n */\n\n`;
const expanded = header + bundleEntry(path.join(srcDir, "index.css")).trim() + "\n";
const minified = minifyCss(expanded);

const marketingRaw = `/*! FatheadUI Marketing Add-On v${pkg.version} | MIT License */\n` +
  fs.readFileSync(path.join(srcDir, "marketing.css"), "utf8").trim() + "\n";
const marketingMin = minifyCss(marketingRaw);

const cyberdogRaw = fs.readFileSync(path.join(themesDir, "cyberdog.css"), "utf8").trim() + "\n";
const cyberdogMin = minifyCss(cyberdogRaw);

const expandedPath = path.join(distDir, "fathead-ui.css");
const minifiedPath = path.join(distDir, "fathead-ui.min.css");
const marketingPath = path.join(distDir, "marketing.css");
const marketingMinPath = path.join(distDir, "marketing.min.css");
const cyberdogPath = path.join(distThemesDir, "cyberdog.css");
const cyberdogMinPath = path.join(distThemesDir, "cyberdog.min.css");
const rootCompatPath = path.join(root, "fathead-ui.css");
const sriPath = path.join(distDir, "sri.json");

const expandedStats = statsFor(Buffer.from(expanded, "utf8"));
const minifiedStats = statsFor(Buffer.from(minified, "utf8"));
const marketingStats = statsFor(Buffer.from(marketingMin, "utf8"));
const cyberdogStats = statsFor(Buffer.from(cyberdogMin, "utf8"));

const docValues = {
  version: pkg.version,
  coreGzip: kb(minifiedStats.gzipBytes),
  marketingGzip: kb(marketingStats.gzipBytes),
  coreSri: minifiedStats.sri
};
const docFiles = [path.join(root, "README.md"), path.join(root, "available-html-elements.md")];

if (process.argv.includes("--check")) {
  const current = fs.existsSync(minifiedPath) ? fs.readFileSync(minifiedPath, "utf8") : "";
  const currentMkt = fs.existsSync(marketingMinPath) ? fs.readFileSync(marketingMinPath, "utf8") : "";
  const currentCyberdog = fs.existsSync(cyberdogMinPath) ? fs.readFileSync(cyberdogMinPath, "utf8") : "";
  if (current !== minified || currentMkt !== marketingMin || currentCyberdog !== cyberdogMin) {
    console.error("dist CSS artifacts are out of date. Run `npm run build`.");
    process.exit(1);
  }
  for (const docPath of docFiles) {
    if (!fs.existsSync(docPath)) continue;
    const raw = fs.readFileSync(docPath, "utf8");
    const synced = syncDocContent(raw, docValues);
    if (raw !== synced) {
      console.error(`${path.basename(docPath)} metadata/SRI is out of date. Run \`npm run build\`.`);
      process.exit(1);
    }
  }
  console.log("FatheadUI dist artifacts and docs are up to date.");
  process.exit(0);
}

fs.writeFileSync(expandedPath, expanded);
fs.writeFileSync(minifiedPath, minified);
fs.writeFileSync(marketingPath, marketingRaw);
fs.writeFileSync(marketingMinPath, marketingMin);
fs.writeFileSync(cyberdogPath, cyberdogRaw);
fs.writeFileSync(cyberdogMinPath, cyberdogMin);
fs.writeFileSync(rootCompatPath, expanded);

for (const docPath of docFiles) {
  if (!fs.existsSync(docPath)) continue;
  const raw = fs.readFileSync(docPath, "utf8");
  const synced = syncDocContent(raw, docValues);
  if (raw !== synced) {
    fs.writeFileSync(docPath, synced);
  }
}

const manifest = {
  name: pkg.name,
  version: pkg.version,
  generatedAt: new Date().toISOString(),
  files: {
    "dist/fathead-ui.css": expandedStats,
    "dist/fathead-ui.min.css": minifiedStats,
    "dist/marketing.min.css": marketingStats,
    "dist/themes/cyberdog.min.css": cyberdogStats
  }
};
fs.writeFileSync(sriPath, JSON.stringify(manifest, null, 2) + "\n");

console.log(`Built FatheadUI v${pkg.version}`);
console.log(`  dist/fathead-ui.css          : ${kb(expandedStats.bytes)} (${kb(expandedStats.gzipBytes)} gzip)`);
console.log(`  dist/fathead-ui.min.css      : ${kb(minifiedStats.bytes)} (${kb(minifiedStats.gzipBytes)} gzip)`);
console.log(`  dist/marketing.min.css       : ${kb(marketingStats.bytes)} (${kb(marketingStats.gzipBytes)} gzip)`);
console.log(`  dist/themes/cyberdog.min.css : ${kb(cyberdogStats.bytes)} (${kb(cyberdogStats.gzipBytes)} gzip)`);
console.log(`  SRI (core min)               : ${minifiedStats.sri}`);
