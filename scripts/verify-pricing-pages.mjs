// Check the actual static export, including provider-scoped IDs with slashes.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { formatRate, modelPath, money, providers } from "../src/lib/pricing.ts";

const { rates, checked } = JSON.parse(readFileSync("src/data/prices.json", "utf8"));
const sitemap = readFileSync("dist/sitemap.xml", "utf8");
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
const expected = [
  "/",
  "/partners",
  "/compare",
  ...Object.keys(providers).map((id) => "/pricing/" + id),
  ...rates.map(modelPath),
];
assert.deepEqual(paths.sort(), expected.sort(), "Only active pages belong in the sitemap");

const readPage = (path) => readFileSync("dist" + (path === "/" ? "/index" : path) + ".html", "utf8");
const pages = new Map();
for (const path of paths) {
  const html = readPage(path);
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  assert.ok(canonical && new URL(canonical).pathname === path, "Wrong canonical for " + path);
  assert.doesNotMatch(html, /name="robots" content="noindex/, path);
  if (path !== "/partners") assert.ok(html.includes('dateTime="' + checked + '"'), path);
  pages.set(path, html);
}

for (const rate of rates) {
  const path = modelPath(rate);
  const html = pages.get(path);
  assert.ok(
    pages.get("/pricing/" + rate.provider).includes('href="' + path + '"'),
    "Missing link to " + path,
  );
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
for (const path of ["/leaderboard", "/benchmarks", "/archive/compare", "/explore", "/about", "/api-docs"]) {
  assert.match(readPage(path), /name="robots" content="noindex/, path);
}
console.log(
  "Verified",
  paths.length,
  "active pages and",
  rates.length,
  "model prices and default estimates.",
);
