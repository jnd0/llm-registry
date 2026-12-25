// Check the actual static export, including provider-scoped IDs with slashes.
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { loadExportedArray } from "./load-ts-data.cjs";
import { readFileSync, readdirSync } from "node:fs";
import { formatRate, modelPath, money, providers, newestReleases, sameModel } from "../src/lib/pricing.ts";

const { rates, checked } = JSON.parse(readFileSync("src/data/prices.json", "utf8"));
const sitemap = readFileSync("dist/sitemap.xml", "utf8");
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
const expected = [
  "/",
  "/compare",
  ...Object.keys(providers).map((id) => "/pricing/" + id),
  ...rates.map(modelPath),
];
const exported = readdirSync("dist", { recursive: true }).filter(
  (name) =>
    name.endsWith(".html") && !["index.html", "partners.html", "404.html", "_not-found.html"].includes(name),
);
assert.deepEqual(paths.sort(), ["/", ...exported.map((name) => "/" + name.slice(0, -5))].sort());
const pricingPaths = new Set(expected);
const models = loadExportedArray("src/data/models.ts", "models");
const scores = new Map();
function collect(model) {
  for (const [id, entry] of Object.entries(model.scores)) {
    if (entry.score == null) continue;
    if (!scores.has(id)) scores.set(id, new Map());
    scores.get(id).set(model.id, entry.score.toFixed(1));
  }
  model.variants?.forEach(collect);
}
models.forEach(collect);
for (const provider of Object.keys(providers)) {
  const icon = readFileSync("dist/providers/" + provider + ".svg");
  assert.ok(icon.length < 15000 && icon.toString().startsWith("<svg"), provider);
}

const readPage = (path) => readFileSync("dist" + (path === "/" ? "/index" : path) + ".html", "utf8");
const pages = new Map();
for (const path of paths) {
  const html = readPage(path);
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  assert.ok(canonical && new URL(canonical).pathname === path, "Wrong canonical for " + path);
  assert.doesNotMatch(html, /name="robots" content="noindex/, path);
  if (pricingPaths.has(path)) {
    assert.ok(html.includes('dateTime="' + checked + '"'), path);
    pages.set(path, html);
  }
  if (path === "/leaderboard" || path.startsWith("/leaderboard/")) {
    assert.match(html, /data-ranking-preview/, path);
  }
  if (path.startsWith("/benchmark/")) {
    const entries = scores.get(path.slice("/benchmark/".length)) ?? new Map();
    const rows = [...html.matchAll(/<tr data-ranking="([^"]+)"[^>]*>([\s\S]*?)<\/tr>/g)];
    assert.equal(rows.length, entries.size, path);
    for (const [, id, row] of rows) {
      assert.ok(
        row.includes('href="/model/' + id + '"') && row.includes(">" + entries.get(id) + "<"),
        path + " " + id,
      );
    }
  }
}

const feed = readFileSync("dist/releases.xml", "utf8");
const items = [...feed.matchAll(/<item>([\s\S]+?)<\/item>/g)];
const latest = newestReleases(rates, checked).slice(0, 50);
assert.equal(items.length, latest.length);
assert.ok(items.length && pages.get("/").includes('href="/releases.xml"'));
assert.equal(
  new Set(items.map(([, item]) => item.match(/<guid[^>]*>([^<]+)<\/guid>/)?.[1])).size,
  items.length,
);
for (const [index, [, item]] of items.entries()) {
  const expected = latest[index];
  assert.ok(item.includes(modelPath(expected) + "</link>"));
  assert.ok(item.includes(new Date(expected.released).toUTCString()));
}

for (const rate of rates) {
  const path = modelPath(rate);
  const html = pages.get(path);
  assert.ok(
    pages.get("/pricing/" + rate.provider).includes('href="' + path + '"'),
    "Missing link to " + path,
  );
  for (const other of rates.filter((r) => r !== rate && sameModel(r, rate))) {
    assert.ok(html.includes('href="' + modelPath(other) + '"'), "Missing alternative price on " + path);
  }
  const facts = Object.fromEntries(
    [...html.matchAll(/<dt[^>]*>([^<]+)<\/dt><dd[^>]*>([^<]+)<\/dd>/g)].map(([, k, v]) => [k, v]),
  );
  assert.equal(facts["API model ID"], rate.id, path);
  assert.equal(facts["Input per 1M tokens"], formatRate(rate.input), path);
  assert.equal(facts["Output per 1M tokens"], formatRate(rate.output), path);
  assert.ok(html.includes('href="' + providers[rate.provider].url + '"'), path);
  const estimate = html.match(/Monthly estimate<\/h2><strong[^>]*>([^<]+)<\/strong>/)?.[1];
  assert.equal(estimate, money(10 * rate.input + 2 * rate.output).replace("<", "&lt;"), path);
}
for (const path of ["/", "/pricing/moonshotai"]) {
  const bytes = gzipSync(pages.get(path)).length;
  console.log(path, bytes, "bytes gzipped");
  assert.ok(bytes < 45 * 1024, path + " exceeds the HTML budget");
  assert.doesNotMatch(pages.get(path), /data:image\/svg\+xml/);
}
console.log(
  "Verified",
  paths.length,
  "active pages and",
  rates.length,
  "model prices and default estimates.",
);
