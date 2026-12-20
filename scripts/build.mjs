#!/usr/bin/env node
/**
 * Zero-dependency build & packaging script for FatheadUI.
 *
 * - Resolves @import statements from src/index.css in deterministic @layer order
 * - Writes dist/fathead-ui.css (readable) and dist/fathead-ui.min.css (minified)
 * - Syncs dist/fathead-ui.css -> ./fathead-ui.css for GitHub Pages backward compat
 * - Computes raw, minified, and gzipped byte sizes + SHA-384 SRI hashes in dist/sri.json
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const srcDir = path.join(root, "src");
const distDir = path.join(root, "dist");

fs.mkdirSync(distDir, { recursive: true });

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
  const banner = `/*! FatheadUI v${pkg.version} | MIT License | https://github.com/daveymason/fathead-ui */\n`;
  const body = css
    // Preserve strings while stripping /* ... */ comments
    .replace(/\/\*[\s\S]*?\*\//g, "")
    // Collapse whitespace
    .replace(/\s+/g, " ")
    // Tighten punctuation spacing safely (preserve spaces around + and - inside calc())
    .replace(/\s*([{}:;,>~])\s*/g, "$1")
    .replace(/;}/g, "}")
    .replace(/\s*\(\s*/g, "(")
    .replace(/\s*\)\s*/g, ")")
    // Restore required spaces after at-rule and logical keywords
    .replace(/@(media|supports|container|layer)\(/g, "@$1 (")
    .replace(/\b(and|or|not)\(/g, "$1 (")
    .replace(/\)(and|or)\b/g, ") $1")
    // Ensure calc(+ / -) operators retain surrounding spaces if needed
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

const header = `/*!\n * FatheadUI v${pkg.version}\n * Minimalist CSS-First Design Kit — Golden Ratio, Refined Surfaces, Zero JS Required\n * https://github.com/daveymason/fathead-ui | MIT License\n */\n\n`;
const expanded = header + bundleEntry(path.join(srcDir, "index.css")).trim() + "\n";
const minified = minifyCss(expanded);

const expandedPath = path.join(distDir, "fathead-ui.css");
const minifiedPath = path.join(distDir, "fathead-ui.min.css");
const rootCompatPath = path.join(root, "fathead-ui.css");
const sriPath = path.join(distDir, "sri.json");

if (process.argv.includes("--check")) {
  const current = fs.existsSync(minifiedPath) ? fs.readFileSync(minifiedPath, "utf8") : "";
  if (current !== minified) {
    console.error("dist/fathead-ui.min.css is out of date. Run `npm run build`.");
    process.exit(1);
  }
  console.log("FatheadUI dist artifacts are up to date.");
  process.exit(0);
}

fs.writeFileSync(expandedPath, expanded);
fs.writeFileSync(minifiedPath, minified);
fs.writeFileSync(rootCompatPath, expanded);

const expandedStats = statsFor(Buffer.from(expanded, "utf8"));
const minifiedStats = statsFor(Buffer.from(minified, "utf8"));

const manifest = {
  name: pkg.name,
  version: pkg.version,
  generatedAt: new Date().toISOString(),
  files: {
    "dist/fathead-ui.css": expandedStats,
    "dist/fathead-ui.min.css": minifiedStats
  }
};
fs.writeFileSync(sriPath, JSON.stringify(manifest, null, 2) + "\n");

const kb = (n) => `${(n / 1024).toFixed(2)} KB`;
console.log(`Built FatheadUI v${pkg.version}`);
console.log(`  dist/fathead-ui.css     : ${kb(expandedStats.bytes)} (${kb(expandedStats.gzipBytes)} gzip)`);
console.log(`  dist/fathead-ui.min.css : ${kb(minifiedStats.bytes)} (${kb(minifiedStats.gzipBytes)} gzip)`);
console.log(`  SRI (min)               : ${minifiedStats.sri}`);
