// Check the actual static export, including provider-scoped IDs with slashes.
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { loadExportedArray } from "./load-ts-data.cjs";
import { readFileSync, readdirSync } from "node:fs";
import { hasMeasuredResult } from "../src/lib/stats.ts";
import { useCases } from "../src/lib/use-cases.ts";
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

const pricingPaths = new Set(expected);
const models = loadExportedArray("src/data/models.ts", "models");
const scores = new Map();
const configurations = new Map();
function collect(model, family) {
  configurations.set(model.id, { model, family });
  for (const [id, entry] of Object.entries(model.scores)) {
    if (entry.score == null) continue;
    if (!scores.has(id)) scores.set(id, new Map());
    scores.get(id).set(model.id, entry.score.toFixed(1));
  }
  model.variants?.forEach((variant) => collect(variant, family));
}
models.forEach((model) => collect(model, model.id));
for (const provider of Object.keys(providers)) {
  const icon = readFileSync("dist/providers/" + provider + ".svg");
  assert.ok(icon.length < 15000 && icon.toString().startsWith("<svg"), provider);
}

const readPage = (path) => readFileSync("dist" + (path === "/" ? "/index" : path) + ".html", "utf8");
const aliases = JSON.parse(readFileSync("src/data/model-links.json", "utf8"));
const destinations = new Map(rates.map((rate) => [rate.provider + "/" + rate.id, modelPath(rate)]));
const target = (id) => (Object.hasOwn(aliases, id) ? "/models/" + aliases[id] : "/model/" + id);
for (const [id, key] of Object.entries(aliases)) {
  assert.ok(paths.includes(target(id)), "Missing permanent destination for " + id);
  if (!destinations.has(key)) {
    const page = readPage(target(id));
    assert.match(page, /Archived deployment/);
    assert.doesNotMatch(page, /Monthly estimate/);
  }
}
const indexable = ["/"];
for (const name of exported) {
  const path = "/" + name.slice(0, -5);
  if (
    path.startsWith("/benchmark/") &&
    models.filter((model) => hasMeasuredResult(model, path.split("/")[2])).length < 3
  ) {
    assert.match(readPage(path), /name="robots" content="noindex, follow"/, path);
  } else indexable.push(path);
}
assert.deepEqual(paths.sort(), indexable.sort());
for (const model of models.filter((m) => m.tier !== "discovered")) {
  const path = target(model.id);
  assert.ok(paths.includes(path), path);
  if (path.startsWith("/models/")) {
    assert.ok(!paths.includes("/model/" + model.id));
    const page = readPage(path);
    if (Object.values(model.scores).some((entry) => entry.score != null)) {
      assert.match(page, /<title>[^<]*benchmarks/i, path);
    }
    for (const [id, entry] of Object.entries(model.scores)) {
      if (entry.score != null) assert.ok(page.includes('href="/benchmark/' + id + '"'), path + " " + id);
    }
  }
}
const budget = readPage("/best-coding-model-under-100").split("</article>")[0];
assert.match(budget, /SWE-bench Verified/);
assert.match(budget, /Latest dated result/);
assert.doesNotMatch(budget, /\/100 across/);
const pick = (html) => html.match(/aria-live="polite"[^>]*>[\s\S]*?href="(\/models\/[^"]+)"/)?.[1];
assert.ok(pick(budget));
assert.equal(
  pick(budget),
  pick(readPage("/benchmark/swe-bench-verified")),
  "Both budget pages must select the same deployment",
);
// Use the actual benchmark table order as an independent reference. The API
// and category HTML both use categoryStandings and could share the same bug.
const benchmarks = loadExportedArray("src/data/benchmarks.ts", "benchmarks");
const domains = loadExportedArray("src/lib/domains.ts", "domainDefinitions");
const expectedLeaders = benchmarks.flatMap(({ id, category, higherIsBetter }) => {
  const html = readPage("/benchmark/" + id);
  const families = new Set();
  const results = [];
  for (const [, modelId] of html.matchAll(/<tr data-ranking="([^"]+)"/g)) {
    const { model, family } = configurations.get(modelId);
    const entry = model.scores[id];
    if (entry.verificationLevel === "estimated" || entry.inheritedFrom || families.has(family)) continue;
    families.add(family);
    results.push({ category, benchmarkId: id, modelId, score: entry.score });
  }
  if (families.size < 2) return [];
  const best = (higherIsBetter ? Math.max : Math.min)(...results.map((r) => r.score));
  assert.equal(results[0].score, best, id);
  return results.filter((r) => r.score === best).map((r) => ({ ...r, participants: families.size }));
});
function checkLeaders(html, categories, apiLeaders) {
  const expected = expectedLeaders.filter((r) => categories.includes(r.category));
  const rendered = [...html.matchAll(/data-leader="([^"]+)"[^>]*>([\s\S]*?)<\/div>/g)];
  assert.equal(rendered.length, expected.length, categories.join(", "));
  if (apiLeaders) assert.equal(apiLeaders.length, expected.length);
  for (const { benchmarkId, modelId, score, participants } of expected) {
    const label = benchmarkId + " " + modelId;
    const row = rendered.find(
      ([, id, body]) => id === benchmarkId && body.includes('href="' + target(modelId) + '"'),
    )?.[2];
    assert.ok(row, label);
    assert.ok(row.includes('href="/benchmark/' + benchmarkId + '"'), label);
    assert.equal(
      row.match(/<span[^>]*>(\d+)(?:<!-- -->)? model families<\/span>/)?.[1],
      String(participants),
      label,
    );
    assert.equal(row.match(/<strong[^>]*>([^<]+)/)?.[1], String(score), label);
    if (apiLeaders)
      assert.ok(
        apiLeaders.some(
          (r) =>
            r.benchmarkId === benchmarkId &&
            r.modelId === modelId &&
            r.score === score &&
            r.participants === participants,
        ),
        label,
      );
  }
}
console.log(
  "Verified benchmark results for",
  new Set(expectedLeaders.map((r) => r.benchmarkId)).size,
  "competitions",
);
for (const { slug, name } of useCases) {
  const path = "/best-for/" + slug;
  const page = readPage(path);
  assert.ok(readPage("/best-for").includes('href="' + path + '"') && readPage("/").includes('href="' + path + '"'), path);
  const picks = [...page.matchAll(/<li[^>]*data-pick="([^"]+)"[^>]*>([\s\S]*?)<\/li>/g)];
  const labels = picks.flatMap(([, kinds]) => kinds.split(" "));
  assert.equal(new Set(labels).size, labels.length, path);
  assert.ok(labels.includes("top") && labels.includes("value"), path);
  for (const [, , pick] of picks) {
    const model = pick.match(/href="(\/models\/[^"]+)"/)?.[1];
    // Each pick must be named as one on the model's own page.
    assert.ok(model && readPage(model).includes('href="' + path + '"'), path + " " + model + " " + name);
  }
  assert.ok(page.includes("creativecommons.org/licenses/by/4.0"), path + " needs the Arena licence");
  if (!process.env.USE_CASE_SPONSORS) assert.doesNotMatch(page, /Sponsored by/, path);
}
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
    if (path === "/leaderboard") {
      const api = JSON.parse(readFileSync("dist/api/v1/leaderboards/all", "utf8"));
      const table = html.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/)?.[1];
      assert.ok(table);
      assert.equal(api.rankingBasis, "coverage");
      for (const row of api.leaderboard.slice(0, 20)) {
        assert.equal(row.average, null);
        assert.ok(table.includes('href="' + target(row.modelId) + '"'), row.modelId);
      }
    } else {
      const api = JSON.parse(readFileSync("dist/api/v1/leaderboards/" + path.split("/")[2], "utf8"));
      assert.match(html, /Leaders by benchmark/, path);
      assert.equal(api.rankingBasis, "individual-benchmarks");
      assert.deepEqual(api.leaderboard, []);
      assert.equal(api.totalModelsRanked, 0);
      assert.doesNotMatch(html, /"@type":"ItemList"/);
      checkLeaders(html, [api.category], api.leaders);
      assert.ok(
        api.insufficient.every((row) => row.scoreCount > 0 && row.scoreCount < 3),
        path,
      );
      if (api.qualified.length) {
        const table = html.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/)?.[1];
        assert.ok(table, path);
        assert.ok(
          api.qualified.every((row) => row.scoreCount >= 3),
          path,
        );
        for (const row of api.qualified.slice(0, 20))
          assert.ok(table.includes('href="' + target(row.modelId) + '"'), path + " " + row.modelId);
        for (const row of api.insufficient)
          assert.ok(!table.includes('href="' + target(row.modelId) + '"'), path + " " + row.modelId);
      }
    }
  }
  if (path.startsWith("/domain/")) {
    assert.match(html, /Leaders by benchmark/);
    assert.doesNotMatch(html, /Top Models/);
    const domain = domains.find(
      (d) =>
        d.id
          .toLowerCase()
          .replace(/\s*&\s*/g, "-")
          .replace(/\s+/g, "-") === path.split("/")[2],
    );
    checkLeaders(html, domain.categories);
  }
  if (path.startsWith("/benchmark/")) {
    const entries = scores.get(path.slice("/benchmark/".length)) ?? new Map();
    const rows = [...html.matchAll(/<tr data-ranking="([^"]+)"[^>]*>([\s\S]*?)<\/tr>/g)];
    assert.equal(rows.length, entries.size, path);
    for (const [, id, row] of rows) {
      assert.ok(
        row.includes('href="' + target(id) + '"') && row.includes(">" + entries.get(id) + "<"),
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
