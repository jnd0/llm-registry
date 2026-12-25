import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  displayDate,
  isOffPeak,
  providerLabel,
  modelPath,
  estimateFromRequests,
  validVolume,
  comparisonParams,
  readComparison,
  pricingCsv,
  monthlyCost,
  rateKey,
  providers,
  creditLink,
} from "../src/lib/pricing.ts";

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

test("estimate monthly token volume from requests, including small or zero outputs", () => {
  assert.deepEqual(estimateFromRequests("10000", "1000", "200"), { input: "10", output: "2" });
  assert.deepEqual(estimateFromRequests("1", "1", "0"), { input: "0.000001", output: "0" });
  for (const invalid of ["", "-2", "NaN", "0.5", "Infinity", "1000000000001"]) {
    assert.equal(estimateFromRequests(invalid, "1", "2"), null);
  }
  assert.ok(validVolume("1000000"));
  for (const value of ["", "Infinity", "0xff", "1e8", "-1"]) assert.equal(validVolume(value), false);
});

test("share links isolate deployments, deduplicate, and handle missing or malformed rates", () => {
  const models = ["alpha", "beta"].map((provider) => ({ provider, id: "model/a+b,v2" }));
  const keys = models.map(rateKey);
  const params = comparisonParams("1.25", "0", [...keys, keys[0]]);
  assert.deepEqual(readComparison(new URLSearchParams(params.toString()), models), {
    input: "1.25",
    output: "0",
    selected: keys,
    missing: false,
  });
  assert.deepEqual(readComparison(params, models.slice(0, 1)).selected, [keys[0]]);
  assert.equal(readComparison(params, models.slice(0, 1)).missing, true);
  params.set("input", "-1");
  assert.equal(readComparison(params, models), null);
  assert.equal(readComparison(comparisonParams("1", "1", rates.map(rateKey)), rates).selected.length, 6);
});

test("reviewed deployment aliases keep distinct variants and snapshots separate", () => {
  const links = JSON.parse(readFileSync(new URL("../src/data/model-links.json", import.meta.url)));
  assert.equal(new Set(Object.values(links)).size, Object.keys(links).length);
  assert.equal(links["deepseek-v4-pro"], "deepinfra/deepseek-ai/DeepSeek-V4-Pro");
  assert.equal(links["gemini-3.1-pro"], "google/gemini-3.1-pro-preview");
  assert.equal(links["gemini-3-flash-high"], undefined);
  assert.equal(links["gpt-5-2-high"], undefined);
  assert.equal(links["cohere-command-a-plus"], undefined);
});

test("CSV preserves fractional costs and escapes upstream text", () => {
  const row = { ...rates[0], input: 0.01, output: 2, name: '=SUM("a",1)' };
  const csv = pricingCsv([{ ...row, cost: monthlyCost(row, 0.1, 0) }], "0.1", "0", "2026-12-12");
  assert.equal(csv.split("\r\n").length, 2);
  assert.ok(csv.includes(`"'=SUM(""a"",1)"`));
  assert.ok(csv.includes('"0.001","2026-12-12"'));
});

test("each deployment has a unique route, including nested upstream IDs", () => {
  assert.equal(new Set(rates.map(modelPath)).size, rates.length);
  for (const r of rates) {
    assert.equal(decodeURIComponent(modelPath(r)), "/models/" + rateKey(r));
    assert.match(r.id, /^[a-z0-9][a-z0-9._-]*(\/[a-z0-9][a-z0-9._-]*)*$/i);
    if (r.released !== null) assert.equal(new Date(r.released).toISOString().slice(0, 10), r.released);
    assert.ok(r.maxOutput === null || r.maxOutput > 0);
    assert.ok([true, false, null].includes(r.reasoning));
  }
  assert.equal(
    modelPath({ provider: "groq", id: "openai/gpt-oss-120b" }),
    "/models/groq/openai/gpt-oss-120b",
  );
});

test("review changes to DeepSeek time bands before publishing estimated costs", () => {
  for (const rate of rates.filter((r) => r.provider === "deepseek")) {
    assert.ok(isOffPeak(rate), "Check peak and off-peak pricing for " + rate.id);
    assert.match(providerLabel(rate), /Off-peak/);
    const row = { ...rate, cost: monthlyCost(rate, 1, 1) };
    assert.match(pricingCsv([row], "1", "1", "2026-12-13"), /off-peak rates/);
    assert.equal(isOffPeak({ ...rate, provider: "mistral" }), false);
  }
});

test("release dates render the same short month across browsers and time zones", () => {
  assert.equal(displayDate("2026-09-01"), "1 Sep 2026");
});
