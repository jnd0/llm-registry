import test from "node:test";
import assert from "node:assert/strict";
import { categoryStandings, categoryResult } from "../src/lib/stats.ts";

const scoped = ["a", "b", "c", "d"].map((id) => ({ id, maxScore: 100, higherIsBetter: id !== "d" }));
const model = (id, values) => ({
  id,
  name: id,
  scores: Object.fromEntries(values.map((score, i) => [scoped[i].id, { score }])),
});

test("category eligibility counts zero but excludes estimates and inherited scores", () => {
  const sparse = model("one", [100, 100, 100]);
  sparse.scores.b.verificationLevel = "estimated";
  sparse.scores.c.inheritedFrom = "other";
  assert.deepEqual(categoryResult(sparse, scoped), { model: sparse, count: 1, average: null });
  const result = categoryStandings(
    [sparse, model("two", [98, 98]), model("three", [0, 90, 90]), model("four", [70, 70, 70, 30])],
    scoped,
  );
  assert.deepEqual(
    result.ranked.map((r) => r.average),
    [70, 60],
  );
  assert.deepEqual(
    result.insufficient.map((r) => r.count),
    [1, 2],
  );
});

test("sparse categories show tied leaders and respect lower-is-better benchmarks", () => {
  const result = categoryStandings([model("m", [90, 85, 80, 10]), model("n", [90, null, null, 5])], scoped);
  assert.equal(result.ranked.length, 0);
  assert.deepEqual(
    result.leaders.map((r) => r.model.id),
    ["m", "n", "m", "m", "n"],
  );
});
