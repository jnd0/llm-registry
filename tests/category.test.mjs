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

test("the best measured variant represents its family, including lower-is-better tests", () => {
  const base = model("base", [70, null, 20, 20]);
  const high = model("high", [99, 88, 77, 2]);
  const proxy = model("estimated", [100, 100, 100, 1]);
  for (const entry of Object.values(proxy.scores)) entry.verificationLevel = "estimated";
  base.variants = [high, proxy];
  const other = model("other", [80, null, 77, 3]);
  const { leaders, qualified } = categoryStandings([base, other], scoped);
  assert.deepEqual(
    leaders.map((r) => [r.benchmark.id, r.model.id, r.participants]),
    [
      ["a", "high", 2],
      ["c", "high", 2],
      ["c", "other", 2],
      ["d", "high", 2],
    ],
  );
  assert.deepEqual(
    qualified.map((r) => [r.model.id, r.count]),
    [
      ["high", 4],
      ["base", 3],
      ["other", 3],
    ],
  );
});

test("variants neither compete within one family nor pool scores for eligibility", () => {
  const base = model("base", [90, 80]);
  base.variants = [model("high", [90, null, 80])];
  const composite = model("composite", []);
  composite.scores["aa-math-index"] = { score: 99 };
  const result = categoryStandings(
    [base, composite],
    [...scoped, { id: "aa-math-index", higherIsBetter: true }],
  );
  assert.deepEqual(result.leaders, []);
  assert.deepEqual(result.qualified, []);
  assert.deepEqual(
    result.insufficient.map((r) => [r.model.id, r.count]),
    [
      ["base", 2],
      ["high", 2],
    ],
  );
  const tied = categoryStandings([base, model("other", [90])], scoped);
  assert.deepEqual(
    tied.leaders.map((r) => r.model.id),
    ["base", "other"],
  );
});
