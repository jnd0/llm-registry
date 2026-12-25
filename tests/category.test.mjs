import test from "node:test";
import assert from "node:assert/strict";
import { categoryStandings, measuredCount, hasMeasuredResult } from "../src/lib/stats.ts";

const scoped = ["a", "b", "c", "d"].map((id) => ({ id, maxScore: 100, higherIsBetter: id !== "d" }));
const model = (id, values) => ({
  id,
  name: id,
  scores: Object.fromEntries(values.map((score, i) => [scoped[i].id, { score }])),
});

test("eligibility counts zero but excludes estimates, family proxies and composite indexes", () => {
  const sparse = model("one", [0, 100, 100]);
  sparse.scores.b.verificationLevel = "estimated";
  sparse.scores.c.inheritedFrom = "other";
  sparse.scores["aa-math-index"] = { score: 90 };
  assert.equal(measuredCount(sparse, [...scoped, { id: "aa-math-index" }]), 1);
  const result = categoryStandings(
    [sparse, model("two", [98, 98]), model("three", [100, 100, 100]), model("four", [70, 70, 70, 30])],
    scoped,
  );
  assert.deepEqual(
    result.qualified.map((r) => r.count),
    [4, 3],
  );
  assert.deepEqual(
    result.insufficient.map((r) => r.count),
    [1, 2],
  );
  assert.equal(
    result.qualified.some((r) => "average" in r || "rank" in r),
    false,
  );
  assert.deepEqual(
    result.leaders.map((r) => r.model.id),
    ["three", "three", "three"],
  );
});

test("per-test leaders require competition, keep ties and respect lower-is-better metrics", () => {
  const result = categoryStandings([model("m", [90, 85, 80, 10]), model("n", [90, null, null, 5])], scoped);
  assert.deepEqual(
    result.leaders.map((r) => r.model.id),
    ["m", "n", "n"],
  );
  assert.ok(result.leaders.every((r) => r.participants === 2));
});

test("multiple measured variants contribute only one family to the indexing threshold", () => {
  const base = model("base", []);
  base.variants = [model("v1", [80]), model("v2", [90])];
  assert.ok(hasMeasuredResult(base, "a"));
  assert.equal(hasMeasuredResult(base, "b"), false);
});
