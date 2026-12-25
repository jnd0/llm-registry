import { linkedRates } from "@/lib/model-links";
import { isOffPeak, rateKey } from "@/lib/pricing";
import type { Model } from "@/types";

export function standardDeployment(id: string) {
  const rate = linkedRates.get(id);
  return rate && !isOffPeak(rate) ? rate : undefined;
}

export function budgetCandidates(models: Model[], id: string, unit = "%") {
  return models.flatMap((model) => {
    const entry = model.scores[id];
    if (!entry.verified && entry.verificationLevel !== "provider") return [];
    if (
      entry.verificationLevel === "estimated" ||
      entry.verificationLevel === "community" ||
      entry.inheritedFrom
    )
      return [];
    const rate = standardDeployment(model.id);
    return rate ? [{ key: rateKey(rate), score: String(entry.score) + unit, notes: entry.notes }] : [];
  });
}
