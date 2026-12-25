import type { Model } from "@/types";
import { effortLabel, splitEffort } from "./picks.ts";

export type ArenaBenchmarks = Record<string, { published: string; ratings: Record<string, number> }>;

const sourceIds: Record<string, string> = {
  "lmarena-elo": "arena-text-2026",
  "lmarena-webdev-elo": "arena-webdev-2026",
  "lmarena-vision-elo": "arena-vision-2026",
  "lmarena-document-elo": "arena-document-2026",
  "lmarena-search-elo": "arena-search-2026",
};

/**
 * Arena ratings for registry models, at each model's best effort.
 * A rating needs two reviewed links to the same deployment: one from Arena's name and one from the registry ID.
 */
export function arenaScores(
  benchmarks: ArenaBenchmarks,
  arenaLinks: Record<string, string | null>,
  modelLinks: Record<string, string>,
) {
  const ids = new Map(Object.entries(modelLinks).map(([id, key]) => [key, id]));
  const scores: Record<string, Model["scores"]> = {};
  for (const [benchmark, { published, ratings }] of Object.entries(benchmarks)) {
    for (const [name, score] of Object.entries(ratings)) {
      const { name: base, effort } = splitEffort(name);
      const id = ids.get(arenaLinks[base] ?? "");
      if (!id || (scores[id]?.[benchmark]?.score ?? 0) >= score) continue;
      const label = effortLabel(effort);
      scores[id] = {
        ...scores[id],
        [benchmark]: {
          score,
          sourceId: sourceIds[benchmark],
          asOfDate: published,
          verified: true,
          verificationLevel: "third_party",
          notes: (label && label[0].toUpperCase() + label.slice(1) + ". ") + "Arena ratings change with votes.",
        },
      };
    }
  }
  return scores;
}
