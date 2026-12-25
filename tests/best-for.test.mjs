import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { choosePicks, rankModels, splitEffort, overlapsTop, winsPer100, withinBudget } from "../src/lib/picks.ts";
import { useCases } from "../src/lib/use-cases.ts";
import { guideSponsor } from "../src/lib/sponsorship.ts";

const price = (input, output, open = false) => ({ input, output, open });
const row = (model, rating, extra) => ({ model, rating, lower: rating - 10, upper: rating + 10, votes: 100, ...extra });
const total = (prices) => (key) => prices.get(key).input * 10 + prices.get(key).output * 2;

test("only an effort level is removed from a model name", () => {
  assert.deepEqual(splitEffort("Claude Opus 5.6 (High)"), { name: "Claude Opus 5.6", effort: "High" });
  for (const name of ["Qwen3.8-Max (0902)", "GPT-5.6 Sol (xHigh, Codex Harness)", "Kimi K3"])
    assert.deepEqual(splitEffort(name), { name, effort: null });
});

test("chat boards keep a model's best effort, agent boards keep each effort and its cost", () => {
  const prices = new Map([["a/one", price(1, 2)]]);
  const links = { One: "a/one", Gone: "a/removed", Old: null };
  const rows = [row("One (Medium)", 1400), row("Gone", 1550), row("Unknown (Max)", 1600), row("One (Max)", 1500), row("Old (High)", 1700)];
  const { ranked, missing, retired } = rankModels(rows, links, prices);
  assert.deepEqual(ranked.map((r) => r.effort), ["Max"]);
  assert.deepEqual(missing, ["Unknown", "Gone"]);
  assert.deepEqual(retired, ["Old"]);
  const agent = rankModels(rows.map((r, i) => ({ ...r, taskCost: i + 1 })), links, prices).ranked;
  assert.deepEqual(agent.map((r) => [r.effort, r.taskCost]), [["Max", 4], ["Medium", 1]]);
});

test("picks follow their published rules", () => {
  const prices = new Map([["x/top", price(8, 40)], ["x/cheap", price(0.1, 0.5)], ["x/open", price(2, 6, true)]]);
  const links = { Top: "x/top", Open: "x/open", Cheap: "x/cheap" };
  for (let i = 0; i < 8; i++) {
    links["Mid " + i] = "x/mid" + i;
    prices.set("x/mid" + i, price(3, 9));
  }
  const rows = [row("Top", 1600), ...Array.from({ length: 8 }, (_, i) => row("Mid " + i, 1590 - i)), row("Open", 1500), row("Cheap", 1400)];
  const { ranked } = rankModels(rows, links, prices);
  const picks = choosePicks(ranked, prices, total(prices));
  // Cheap is eleventh, so it is outside the value pool.
  assert.deepEqual(
    [picks.top.key, picks.value.key, picks.volume.key, picks.open.key],
    ["x/top", "x/open", "x/cheap", "x/open"],
  );
  assert.deepEqual(choosePicks([], prices, total(prices)), { top: undefined, value: undefined, volume: undefined, open: undefined });
});

test("value uses measured task cost when there is one, and equal costs go to the higher rating", () => {
  const prices = new Map([["a/a", price(1, 1)], ["b/b", price(9, 9)], ["c/c", price(9, 9)]]);
  const { ranked } = rankModels(
    [row("A", 1500, { taskCost: 5 }), row("B", 1490, { taskCost: 2 }), row("C", 1480, { taskCost: 2 })],
    { A: "a/a", B: "b/b", C: "c/c" },
    prices,
  );
  assert.equal(choosePicks(ranked, prices, total(prices)).value.key, "b/b");
});

test("margins of error and expected wins describe distance from first place", () => {
  const ranked = [1500, 1481, 1479].map((rating, i) => ({ ...row("m", rating), key: "k" + i }));
  assert.deepEqual(overlapsTop(ranked).map((r) => r.key), ["k1"]);
  assert.equal(winsPer100(1500, 1500), 50);
  assert.equal(winsPer100(1400, 1500), 36);
});

test("a budget includes costs that equal it", () => {
  assert.ok(0.07 * 100 > 7 && withinBudget(0.07 * 100, 7));
  assert.ok(withinBudget(0, 0) && !withinBudget(0.01, 0) && !withinBudget(7.0001, 7));
});

test("every guide has a board, distinct copy and at least one priced pick in the current snapshot", () => {
  const { boards } = JSON.parse(readFileSync("src/data/arena.json", "utf8"));
  const links = JSON.parse(readFileSync("src/data/arena-models.json", "utf8"));
  const { rates } = JSON.parse(readFileSync("src/data/prices.json", "utf8"));
  const prices = new Map(rates.map((r) => [r.provider + "/" + r.id, r]));
  assert.equal(new Set(useCases.map((u) => u.slug)).size, useCases.length);
  assert.equal(new Set(useCases.map((u) => u.board)).size, useCases.length);
  // A rolling alias can move to a different model than the one Arena rated.
  for (const [name, key] of Object.entries(links)) assert.doesNotMatch(prices.get(key)?.name ?? "", /latest/i, name);
  for (const { slug, board } of useCases) {
    const { rows, agent } = boards[board];
    assert.ok(rows.every((r) => r.lower <= r.rating && r.rating <= r.upper && agent === r.taskCost > 0), slug);
    assert.ok(rankModels(rows, links, prices).ranked.length >= 10, slug);
  }
});

test("guide sponsors are off by default, tagged by guide and rejected when misconfigured", () => {
  const slugs = ["legal", "biotech"];
  const config = JSON.stringify({ legal: { name: "Brand", url: "https://example.org/?ref=1" } });
  assert.equal(guideSponsor("legal", slugs), null);
  assert.equal(guideSponsor("biotech", slugs, config), null);
  const url = new URL(guideSponsor("legal", slugs, config).url);
  assert.equal(url.searchParams.get("utm_campaign"), "best-for");
  assert.equal(url.searchParams.get("utm_content"), "legal");
  assert.throws(() => guideSponsor("legal", ["biotech"], config), /Unknown guide/);
  assert.throws(() => guideSponsor("legal", slugs, config.replace("https", "http")));
  assert.throws(() => guideSponsor("legal", slugs, "{"));
});
