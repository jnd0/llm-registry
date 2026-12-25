import test from "node:test";
import assert from "node:assert/strict";
import { matchesPrice, modelKey, sameModel, newestReleases } from "../src/lib/pricing.ts";
import { shouldRefresh, reviewSummary, priceHistory } from "../scripts/price-review.mjs";

const first = {
  provider: "host",
  id: "one",
  canonical: "lab/model",
  name: "Model",
  released: "2026-11-01",
  input: 1,
  output: 4,
};
const second = { ...first, provider: "other", id: "two", input: 2 };
const snapshot = { source: "https://models.dev/api.json", checked: "2026-12-01", rates: [first] };

test("link API prices only on an exact canonical ID and keep unmatched listings distinct", () => {
  assert.ok(sameModel(first, second));
  assert.equal(modelKey(first), modelKey(second));
  assert.equal(sameModel(first, { ...second, canonical: "other/model" }), false);
  const a = { ...first, canonical: null },
    b = { ...second, canonical: null };
  assert.equal(sameModel(a, b), false);
  assert.notEqual(modelKey(a), modelKey(b));
});

test("the release feed skips undated and future APIs, and deduplicates shared models", () => {
  const next = { ...second, canonical: "lab/next", released: "2026-11-04" };
  const rows = [
    first,
    second,
    { ...first, canonical: null, released: null },
    next,
    { ...first, canonical: "lab/later", released: "2026-12-02" },
  ];
  assert.deepEqual(newestReleases(rows, snapshot.checked), [next, first]);
});

test("daily checks propose material changes immediately and date-only refreshes after seven days", () => {
  const tomorrow = { ...snapshot, checked: "2026-12-02" };
  assert.equal(shouldRefresh(snapshot, tomorrow), false);
  assert.equal(shouldRefresh(snapshot, { ...snapshot, checked: "2026-12-08" }), true);
  for (const rates of [
    [],
    [first, second],
    [{ ...first, input: 3 }],
    [{ ...first, released: "2026-11-02" }],
  ]) {
    assert.ok(shouldRefresh(snapshot, { ...tomorrow, rates }));
  }
});

test("price review summaries identify the provider, deployment and direction of changes", () => {
  const previous = { ...snapshot, rates: [first, second] };
  const next = {
    ...snapshot,
    rates: [
      { ...first, input: 3 },
      { ...second, id: "three" },
    ],
  };
  const summary = reviewSummary(previous, next);
  assert.match(summary, /Added \(1\)\n- `other\/three`/);
  assert.match(summary, /Removed \(1\)\n- `other\/two`/);
  assert.match(summary, /host\/one  1 \/ 4 → 3 \/ 4/);
});

test("search accepts readable names, spacing and exact provider IDs", () => {
  const fields = ["togetherai/Qwen/Qwen4-Max", "Together AI Qwen4 Max"];
  assert.ok(matchesPrice("Qwen 4 max", ...fields));
  assert.ok(matchesPrice("TogetherAI Qwen4", ...fields));
  assert.ok(matchesPrice("togetherai/Qwen/Qwen4-Max", ...fields));
  assert.equal(matchesPrice("Qwen 3.8", ...fields), false);
});

test("price history retains previous observations only for the same deployment", () => {
  const before = { checked: "2026-12-01", rates: [first] };
  const after = { checked: "2026-12-25", rates: [{ ...first, input: 2 }] };
  const history = priceHistory({}, before, after);
  assert.deepEqual(history, {"host/one": [{checked: before.checked, input: first.input, output: first.output}]});
  assert.deepEqual(priceHistory(history, after, after), history);
  assert.deepEqual(priceHistory(history, after, {rates: [{...first, canonical:"new"}]}), {});
  assert.deepEqual(priceHistory(history, after, {rates: []}), {});
});
