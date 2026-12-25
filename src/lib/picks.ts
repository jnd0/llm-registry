// Pure ranking rules for the use-case guides. No editorial or commercial input reaches this file.
export type BoardRow = {
  model: string;
  rating: number;
  lower: number;
  upper: number;
  votes: number;
  // Arena's median USD per completed agent task, for this model at this effort.
  taskCost?: number;
};
export type Ranked = Omit<BoardRow, "model"> & { key: string; name: string; effort: string | null };
type Priced = { input: number; output: number; open: boolean };

export const valuePool = 10;
export const volumeRate = 1;

// Only a reasoning effort is dropped. Dates, harnesses and previews identify a different test subject.
export function splitEffort(model: string) {
  const match = /^(.+?)\s*\((max|xhigh|high|medium|low|minimal)\)$/i.exec(model);
  return match ? { name: match[1], effort: match[2] } : { name: model, effort: null };
}

export const effortLabel = (effort: string | null) =>
  effort ? effort.toLowerCase().replace("xhigh", "extra high") + " effort" : "";

/**
 * Keeps models with a reviewed link to a current price, highest rated first.
 * A null link means the provider has retired the model. Other models without a price are reported as missing.
 * Chat boards keep each deployment's best effort. Agent boards keep every effort, as each has its own cost.
 */
export function rankModels(rows: BoardRow[], links: Record<string, string | null>, prices: ReadonlyMap<string, Priced>) {
  const ranked: Ranked[] = [];
  const missing: string[] = [];
  const retired: string[] = [];
  const seen = new Set<string>();
  for (const { model, ...row } of rows.toSorted((a, b) => b.rating - a.rating)) {
    const { name, effort } = splitEffort(model);
    const key = links[name];
    if (!key || !prices.has(key)) {
      const skipped = key === null ? retired : missing;
      if (ranked.length < valuePool && !skipped.includes(name)) skipped.push(name);
      continue;
    }
    const id = row.taskCost === undefined ? key : key + " " + effort;
    if (seen.has(id)) continue;
    seen.add(id);
    ranked.push({ key, name, effort, ...row });
  }
  return { ranked, missing, retired };
}

export type PickKind = "top" | "value" | "volume" | "open";

export const pickLabels: Record<PickKind, { name: string; rule: string }> = {
  top: { name: "Top rated", rule: "Highest rating" },
  value: { name: "Best value", rule: "Cheapest of the ten highest rated" },
  volume: { name: "High volume", rule: "Best rated at $1 or less per million tokens" },
  open: { name: "Open weights", rule: "Best rated model you can host yourself" },
};

/** Four rules, each with one answer. Ties go to the higher rating. */
export function choosePicks(
  ranked: Ranked[],
  prices: ReadonlyMap<string, Priced>,
  monthly: (key: string) => number,
): Partial<Record<PickKind, Ranked>> {
  const cost = (row: Ranked) => row.taskCost ?? monthly(row.key);
  const cheapest = (best: Ranked, row: Ranked) => (cost(row) < cost(best) ? row : best);
  const pool = ranked.slice(0, valuePool);
  return {
    top: ranked[0],
    value: pool.length ? pool.reduce(cheapest) : undefined,
    volume: ranked.find(({ key }) => {
      const price = prices.get(key)!;
      return price.input <= volumeRate && price.output <= volumeRate;
    }),
    open: ranked.find(({ key }) => prices.get(key)!.open),
  };
}

/** Models whose published 95% interval overlaps the leader's. Overlap alone does not make them tied. */
export function overlapsTop(ranked: Ranked[]) {
  const [top, ...rest] = ranked;
  return top ? rest.filter((row) => row.upper >= top.lower && row.key !== top.key) : [];
}

/** Whether a cost fits a budget. Allows for floating point error, so $0.07 × 100 fits $7. */
export const withinBudget = (cost: number, budget: number) => cost <= budget * (1 + 1e-9);

/** Expected wins in 100 head-to-heads against the leader. Arena ratings use a 400-point logistic scale. */
export function winsPer100(rating: number, top: number) {
  return Math.round(100 / (1 + 10 ** ((top - rating) / 400)));
}
