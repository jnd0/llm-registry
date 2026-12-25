import { linkedRates } from "@/lib/model-links";
import { isOffPeak, rateKey } from "@/lib/pricing";
import type { Model, Benchmark } from "@/types";

export function standardDeployment(id: string) {
  const rate = linkedRates.get(id);
  return rate && !isOffPeak(rate) ? rate : undefined;
}

export function benchmarkResults(models: Model[], benchmark: Benchmark) {
  const { id, higherIsBetter } = benchmark;
  return models
    .filter((m) => m.scores[id]?.score != null)
    .sort((a, b) => (higherIsBetter ? -1 : 1) * (a.scores[id].score! - b.scores[id].score!));
}

export function budgetCandidates(models: Model[], id: string, unit = "%") {
  return models.flatMap((model) => {
    const entry = model.scores[id];
    if (entry?.score == null || (!entry.verified && entry.verificationLevel !== "provider")) return [];
    if (
      entry.verificationLevel === "estimated" ||
      entry.verificationLevel === "community" ||
      entry.inheritedFrom
    )
      return [];
    const rate = standardDeployment(model.id);
    return rate
      ? [
          {
            key: rateKey(rate),
            score: String(entry.score) + unit,
            value: entry.score,
            notes: entry.notes,
            date: entry.asOfDate,
            aa: entry.sourceId === "artificial-analysis",
          },
        ]
      : [];
  });
}
