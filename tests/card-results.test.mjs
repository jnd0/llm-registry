import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { arenaScores } from "../src/lib/arena-benchmarks.ts";

const { loadExportedValue } = createRequire(import.meta.url)("../scripts/load-ts-data.cjs");
const reports = loadExportedValue("src/data/card-results.ts", "reports");
const models = loadExportedValue("src/data/models.ts", "models");
const sources = new Map(loadExportedValue("src/data/sources.ts", "sources").map((s) => [s.id, s]));
const all = models.flatMap((m) => [m, ...(m.variants ?? [])]);

test("each card score belongs to a known model, has a dated source and is recorded once", () => {
  const ids = new Set(all.map((m) => m.id));
  const seen = new Set();
  for (const { benchmark, source, date, scores } of reports) {
    assert.equal(sources.get(source)?.updatedAt, date, source);
    for (const id of Object.keys(scores)) {
      assert.ok(ids.has(id), "Unknown model " + id);
      const key = benchmark + " " + id;
      assert.ok(!seen.has(key), "Two figures for " + key);
      seen.add(key);
    }
  }
});

test("card scores reach the registry with their provenance", () => {
  const scores = all.find((m) => m.id === "gpt-6-3-astra").scores;
  assert.equal(scores["terminal-bench-4-1"].sourceId, "openai-gpt63-announce");
  assert.equal(scores["terminal-bench-4-1"].verified, false);
  assert.equal(scores["healthbench-professional"].verificationLevel, "third_party");
});

test("Arena ratings need two links to one deployment and keep the best effort", () => {
  const benchmarks = {
    "lmarena-elo": {
      published: "2026-12-24",
      ratings: { "One (Low)": 1400, "One (xHigh)": 1500, One: 1450, Two: 1600, Retired: 1700, Unknown: 1800 },
    },
  };
  const scores = arenaScores(benchmarks, { One: "lab/one", Two: "lab/two", Retired: null }, { "model-one": "lab/one" });
  assert.deepEqual(Object.keys(scores), ["model-one"]);
  const rating = scores["model-one"]["lmarena-elo"];
  assert.equal(rating.score, 1500);
  assert.equal(rating.asOfDate, "2026-12-24");
  assert.equal(rating.notes, "Extra high effort. Arena ratings change with votes.");
});
