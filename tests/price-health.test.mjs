import test from "node:test";
import assert from "node:assert/strict";
import { priceProblems, checkPrices } from "../scripts/price-health.mjs";
import { hasCatalogChanges } from "../scripts/price-review.mjs";

const success = { event: "schedule", conclusion: "success", created_at: "2026-12-24T02:17:00Z" };
const now = Date.parse("2026-12-25T13:00:00Z");
test("manual runs cannot hide missed schedules, failed runs, or an unpublished snapshot", () => {
  assert.deepEqual(priceProblems([success], "2026-12-25", now), []);
  assert.equal(priceProblems([{ ...success, event: "workflow_dispatch" }], "2026-12-25", now).length, 1);
  assert.equal(priceProblems([{ ...success, conclusion: "failure" }, success], "2026-12-25", now).length, 1);
  assert.equal(priceProblems([success], "2026-12-01", now).length, 1);
  assert.equal(priceProblems([success], "2026-12-27", now + 86400000).length, 1);
});
test("date-only refreshes do not trigger price change issues", () => {
  const prev = { rates: [{ input: 1 }], checked: "2026-12-01" };
  assert.equal(hasCatalogChanges(prev, { ...prev, checked: "2026-12-10" }), false);
  assert.equal(hasCatalogChanges(prev, { ...prev, rates: [{ input: 2 }] }), true);
});
test("health monitor opens a single issue, updates it and closes after recovery", async () => {
  const date = new Date().toISOString();
  let runs = [];
  let arena = date;
  const issues = [],
    writes = [];
  const api = async (path, method = "GET", data) => {
    if (path.startsWith("actions/")) return { workflow_runs: runs };
    if (path.startsWith("contents/"))
      return { content: Buffer.from(JSON.stringify({ checked: path.includes("arena.json") ? arena : date })).toString("base64") };
    if (method === "GET") return issues;
    writes.push(method);
    if (method === "POST") issues.push({ ...data, number: 8 });
    else Object.assign(issues[0], data);
  };
  await checkPrices(api, "main", false);
  assert.deepEqual(writes, []);
  await checkPrices(api, "main", true);
  await checkPrices(api, "main", true);
  assert.deepEqual(writes, ["POST"]);
  runs = [{ ...success, conclusion: "failure", html_url: "https://example.com" }];
  await checkPrices(api, "main", true);
  assert.match(issues[0].body, /failure/);
  runs = [{ ...success, created_at: date }];
  await checkPrices(api, "main", true);
  assert.equal(issues[0].state, "closed");
  // An Arena outage leaves the refresh green, so its snapshot is checked separately.
  arena = "2026-01-01";
  assert.match((await checkPrices(api, "main", false)).join(), /Arena rating snapshot is stale/);
});
