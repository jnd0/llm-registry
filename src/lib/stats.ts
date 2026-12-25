import type { Model, Benchmark } from "@/types";

/**
 * Normalizes a raw score to a 0-100 scale based on the benchmark's max score and specific scaling rules.
 */
export function normalizeScore(score: number, benchmark: Benchmark): number {
  const minScore =
    benchmark.minScore ?? (benchmark.normalization === "elo" || benchmark.id === "lmarena-elo" ? 1000 : 0);
  const normalization = benchmark.normalization ?? (benchmark.id === "lmarena-elo" ? "elo" : "max");

  let normalized = 0;

  if (normalization === "elo" || normalization === "minmax") {
    const denominator = benchmark.maxScore - minScore;
    normalized = denominator > 0 ? ((score - minScore) / denominator) * 100 : 0;
  } else if (normalization === "inverse") {
    normalized = benchmark.maxScore > 0 ? ((benchmark.maxScore - score) / benchmark.maxScore) * 100 : 0;
  } else {
    normalized = benchmark.maxScore > 0 ? (score / benchmark.maxScore) * 100 : 0;
  }

  if (!benchmark.higherIsBetter && normalization !== "inverse") {
    normalized = 100 - normalized;
  }

  return Math.max(0, Math.min(100, normalized));
}

/**
 * Calculates a composite score for a model based on available benchmarks.
 * This is a simple average of normalized scores for now.
 */
export function calculateCompositeScore(model: Model, benchmarks: Benchmark[]): number {
  let total = 0;
  let count = 0;

  benchmarks.forEach((benchmark) => {
    const scoreData = model.scores[benchmark.id];
    if (scoreData && scoreData.score !== null) {
      total += normalizeScore(scoreData.score, benchmark);
      count++;
    }
  });

  return count === 0 ? 0 : Number((total / count).toFixed(1));
}

export function calculateCoverage(model: Model, benchmarks: Benchmark[]): number {
  const definedScores = benchmarks.filter((benchmark) => {
    const scoreData = model.scores[benchmark.id];
    return scoreData && scoreData.score !== null;
  }).length;

  if (benchmarks.length === 0) return 0;
  return Number(((definedScores / benchmarks.length) * 100).toFixed(1));
}

export const minCategoryScores = 3;

export function measured(model: Model, id: string) {
  const entry = model.scores[id];
  return entry?.verificationLevel === "estimated" || entry?.inheritedFrom ? null : (entry?.score ?? null);
}

// These indexes summarize other tests and cannot count as independent evidence.
const compositeIds = new Set(["aa-math-index", "aa-coding-index", "aa-intelligence-index"]);

export function measuredCount(model: Model, scoped: Benchmark[]) {
  return scoped.filter((b) => !compositeIds.has(b.id) && measured(model, b.id) !== null).length;
}

function configurations(model: Model): Model[] {
  return [model, ...(model.variants ?? []).flatMap(configurations)];
}

export function categoryStandings(models: Model[], scoped: Benchmark[]) {
  // A configuration must qualify on its own. Never pool its tests with a sibling's.
  const families = models.filter((m) => m.tier !== "discovered").map(configurations);
  const results = families.flat().map((model) => ({ model, count: measuredCount(model, scoped) }));
  const qualified = results
    .filter((r) => r.count >= minCategoryScores)
    .sort((a, b) => b.count - a.count || a.model.name.localeCompare(b.model.name));
  const insufficient = results
    .filter((r) => r.count > 0 && r.count < minCategoryScores)
    .sort((a, b) => a.model.name.localeCompare(b.model.name));
  const leaders = scoped
    .flatMap((benchmark) => {
      // Each family has one entry per benchmark. Keep the actual configuration
      // and use registry order for equal scores, as on the benchmark page.
      const rows = families
        .flatMap((family) => {
          let best: { model: Model; score: number } | undefined;
          for (const model of family) {
            const score = measured(model, benchmark.id);
            if (
              score !== null &&
              (!best || (benchmark.higherIsBetter ? score > best.score : score < best.score))
            ) {
              best = { model, score };
            }
          }
          return best ? [best] : [];
        })
        .sort((a, b) => (benchmark.higherIsBetter ? b.score - a.score : a.score - b.score));
      // A single observation is not a competition.
      if (rows.length < 2) return [];
      return rows
        .filter((row) => row.score === rows[0].score)
        .map((row) => ({ ...row, benchmark, participants: rows.length }));
    })
    .sort((a, b) => b.participants - a.participants);
  return { qualified, insufficient, leaders };
}

export function hasMeasuredResult(model: Model, id: string): boolean {
  return measured(model, id) !== null || !!model.variants?.some((v) => hasMeasuredResult(v, id));
}

/**
 * Returns the rank of a model for a specific benchmark compared to all other models.
 */
export function getRank(modelId: string, benchmarkId: string, allModels: Model[]): number | null {
  const modelsWithScore = allModels
    .filter((m) => m.scores[benchmarkId] !== undefined)
    .sort((a, b) => {
      const scoreA = a.scores[benchmarkId]?.score || 0;
      const scoreB = b.scores[benchmarkId]?.score || 0;
      return scoreB - scoreA; // Descending
    });

  const rank = modelsWithScore.findIndex((m) => m.id === modelId);
  return rank === -1 ? null : rank + 1;
}

export function formatCurrency(value: number): string {
  if (value === 0) return "Free";
  return `$${value.toFixed(2)}`;
}
