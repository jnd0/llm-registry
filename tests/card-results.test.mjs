import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

test("independent runs are labelled as third-party, and rival cards are not", () => {
  const level = (id, benchmark) => all.find((m) => m.id === id).scores[benchmark].verificationLevel;
  assert.equal(level("gemini-4-neon", "terminal-bench-4-1"), "third_party");
  assert.equal(level("gemini-4-hydrogen", "automationbench-1-5"), "third_party");
  assert.equal(level("gemini-helium", "terminal-bench-4-1"), "provider");
  assert.equal(level("gpt-6-3-astra", "osworld-2-1"), "provider");
});

test("boards from one evaluator do not mix in other runs", () => {
  for (const [benchmark, evaluator] of [
    ["hle-diamond", "Run by Artificial Analysis"],
    ["healthbench-professional", "Run by Artificial Analysis"],
    ["automationbench-1-5", "Run by Zapier"],
    ["frontiercode-2", "Run by Cognition"],
    ["harvey-lab-2", "Harvey rating"],
  ]) {
    const rows = reports.filter((r) => r.benchmark === benchmark);
    assert.ok(rows.length && rows.every((r) => r.independent && r.notes.startsWith(evaluator)), benchmark);
  }
  // Google's own OSWorld figures are the best of three runs. The rest of the board uses averages.
  const osworld = reports.filter((r) => r.benchmark === "osworld-2-1").flatMap((r) => Object.keys(r.scores));
  assert.ok(!osworld.includes("gemini-4-carbon") && !osworld.includes("gemini-4-hydrogen"));
});

test("the stored Arena snapshot covers every Arena benchmark and reaches the registry", () => {
  const { benchmarks } = JSON.parse(readFileSync("src/data/arena.json", "utf8"));
  for (const id of ["elo", "webdev-elo", "vision-elo", "document-elo", "search-elo"].map((name) => "lmarena-" + name)) {
    assert.ok(Object.keys(benchmarks[id].ratings).length >= 20, id);
    const current = all.filter((m) => m.scores[id]?.asOfDate === benchmarks[id].published);
    assert.ok(current.length >= 5, id);
  }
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
