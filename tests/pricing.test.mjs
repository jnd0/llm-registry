import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { monthlyCost, rateKey, providers, creditLink } from "../src/lib/pricing.ts";

const { rates } = JSON.parse(readFileSync(new URL("../src/data/prices.json", import.meta.url)));
test("charge output independently and preserve fractional usage", () => {
  const rate = { input: 2, output: 10 };
  assert.deepEqual(monthlyCost(rate, 0.25, 2), { input: 0.5, output: 20, total: 20.5 });
  assert.equal(monthlyCost(rate, 0, 0).total, 0);
});
test("every price is positive and provider scoped", () => {
  assert.equal(new Set(rates.map(rateKey)).size, rates.length);
  assert.deepEqual(new Set(rates.map((r) => r.provider)), new Set(Object.keys(providers)));
  for (const r of rates) assert.ok(r.input > 0 && r.output > 0 && r.context > 0);
});
test("only relevant active credit links are shown", () => {
  assert.equal(creditLink("Anthropic", "model"), null);
  assert.match(creditLink("Google DeepMind", "model"), /google-for-startups-cloud/);
  assert.match(creditLink("OpenAI", "model"), /utm_source=llm-registry/);
});
