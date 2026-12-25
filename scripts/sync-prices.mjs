// Only standard text rates are comparable. Do not merge deployments by model name.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";

import { providers, rateKey } from "../src/lib/pricing.ts";
import { hasCatalogChanges, shouldRefresh, reviewSummary, priceHistory } from "./price-review.mjs";
const file = "src/data/prices.json";
const previous = JSON.parse(readFileSync(file, "utf8"));
const rate = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9._-]*(\/[a-z0-9][a-z0-9._-]*)*$/i),
  name: z.string().min(1),
  input: z.number().positive().finite(),
  output: z.number().positive().finite(),
  context: z.number().int().positive(),
  provider: z.string(),
  released: z.iso.date().nullable(),
  canonical: z.string().min(1).nullable(),
  maxOutput: z.number().int().positive().nullable(),
  reasoning: z.boolean().nullable(),
  beta: z.boolean(),
  open: z.boolean(),
  vision: z.boolean(),
  tools: z.boolean(),
});
const source = "https://models.dev/api.json";
const response = await fetch(source, { signal: AbortSignal.timeout(30000) });
if (!response.ok) throw Error(`Price import failed: ${response.status}`);
const data = await response.json();
const rates = Object.keys(providers)
  .sort()
  .flatMap((provider) => {
    const rows = Object.values(data[provider].models)
      .filter(
        (m) =>
          m.status !== "deprecated" &&
          (provider !== "alibaba" || /^qwen/i.test(m.id)) &&
          m.modalities?.input?.includes("text") &&
          m.modalities.output?.length === 1 &&
          m.modalities.output[0] === "text" &&
          m.cost?.input > 0 &&
          m.cost?.output > 0,
      )
      .map((m) =>
        rate.parse({
          provider,
          id: m.id,
          // Some hosts reuse the regular name for faster inference tiers.
          name:
            provider === "deepinfra" && /-(ultra|turbo)$/i.test(m.id) && !/\b(ultra|turbo)$/i.test(m.name)
              ? m.name + (/-ultra$/i.test(m.id) ? " Ultra" : " Turbo")
              : m.name,
          input: m.cost.input,
          output: m.cost.output,
          context: m.limit.context,
          // A year or month is not a known release day.
          released: /^\d{4}(-\d{2})?$/.test(m.release_date) ? null : m.release_date || null,
          canonical: m.canonical_model_id ?? null,
          maxOutput: m.limit.output || null,
          reasoning: m.reasoning ?? null,
          beta: m.status === "beta",
          open: m.open_weights,
          vision: m.modalities.input.includes("image"),
          tools: m.tool_call,
        }),
      );
    if (!rows.length || new Set(rows.map((m) => m.id)).size !== rows.length)
      throw Error(`Check ${provider} coverage`);
    return rows.sort((a, b) => a.id.localeCompare(b.id, "en"));
  });
const checked = new Date().toISOString().slice(0, 10);
if (new Set(rates.map((r) => rateKey(r).toLowerCase())).size !== rates.length)
  throw Error("Case-insensitive model route collision");
const next = { source, checked, rates };
if (!process.argv.includes("--scheduled") || shouldRefresh(previous, next)) {
  const historyFile = "src/data/price-history.json";
  const history = priceHistory(JSON.parse(readFileSync(historyFile, "utf8")), previous, next);
  writeFileSync(historyFile, JSON.stringify(history, null, 2) + "\n");
  writeFileSync(file, JSON.stringify(next, null, 2) + "\n");
}
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, "changed=" + hasCatalogChanges(previous, next) + "\n");
}
const summary = reviewSummary(previous, next);
if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
if (process.env.RUNNER_TEMP) writeFileSync(process.env.RUNNER_TEMP + "/price-review.md", summary);
console.log(summary);
