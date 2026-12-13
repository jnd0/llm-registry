// Only standard text rates are comparable. Do not merge deployments by model name.
import { writeFileSync } from "node:fs";
import { z } from "zod";

const providers = ["anthropic", "deepseek", "google", "groq", "mistral", "openai", "xai"];
const rate = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9._-]*(\/[a-z0-9][a-z0-9._-]*)*$/i),
  name: z.string().min(1),
  input: z.number().positive().finite(),
  output: z.number().positive().finite(),
  context: z.number().int().positive(),
  provider: z.string(),
  released: z.iso.date().nullable(),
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
const rates = providers.flatMap((provider) => {
  const rows = Object.values(data[provider].models)
    .filter(
      (m) =>
        m.status !== "deprecated" &&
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
        name: m.name,
        input: m.cost.input,
        output: m.cost.output,
        context: m.limit.context,
        released: m.release_date || null,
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
writeFileSync("src/data/prices.json", JSON.stringify({ source, checked, rates }, null, 2) + "\n");
console.log(`Checked ${rates.length} text rates across ${providers.length} providers on ${checked}`);
