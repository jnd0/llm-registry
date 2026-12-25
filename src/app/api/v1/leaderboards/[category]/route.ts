import { ALL_CATEGORY_SLUG, benchmarkCategories, categoryToSlug, slugToCategory } from "@/lib/categories";
import { calculateCoverage, categoryStandings } from "@/lib/stats";
import { apiAttribution, getLatestScoreDate, jsonWithCache } from "@/lib/api";
import { benchmarks, models } from "@/lib/registry-data";

// Generate static params for all categories
export function generateStaticParams() {
  return [
    { category: ALL_CATEGORY_SLUG },
    ...benchmarkCategories.map((category) => ({
      category: categoryToSlug(category),
    })),
  ];
}

// Static export
export const dynamic = "force-static";

export async function GET(_request: Request, context: { params: Promise<{ category: string }> }) {
  const { category: categorySlug } = await context.params;
  const limit = 100;

  const resolvedCategory = categorySlug === ALL_CATEGORY_SLUG ? null : slugToCategory(categorySlug);
  if (categorySlug !== ALL_CATEGORY_SLUG && !resolvedCategory) {
    return jsonWithCache(
      null,
      {
        error: "Unknown category",
        category: categorySlug,
      },
      { status: 404, lastModified: getLatestScoreDate() },
    );
  }

  const scopedBenchmarks = resolvedCategory
    ? benchmarks.filter((benchmark) => benchmark.category === resolvedCategory)
    : benchmarks;

  const standings = resolvedCategory ? categoryStandings(models, scopedBenchmarks) : null;
  // Keep the global directory ordered by coverage. A category has no overall winner.
  const entries = standings
    ? []
    : models
        .filter((model) => model.tier !== "discovered")
        .map((model) => ({
          modelId: model.id,
          modelName: model.name,
          provider: model.provider,
          releaseDate: model.releaseDate,
          average: null,
          coverage: calculateCoverage(model, benchmarks),
          scoreCount: benchmarks.filter((b) => model.scores[b.id]?.score != null).length,
        }))
        .filter((entry) => entry.scoreCount > 0)
        .sort((a, b) => b.coverage - a.coverage || a.modelName.localeCompare(b.modelName))
        .slice(0, limit)
        .map((entry, index) => ({ rank: index + 1, ...entry }));

  return jsonWithCache(
    null,
    {
      category: resolvedCategory ?? "All",
      categorySlug,
      benchmarkCount: scopedBenchmarks.length,
      totalModelsRanked: entries.length,
      rankingBasis: standings ? "individual-benchmarks" : "coverage",
      leaderboard: entries,
      ...(standings && {
        qualified: standings.qualified.map(({ model, count }) => ({ modelId: model.id, scoreCount: count })),
        insufficient: standings.insufficient.map(({ model, count }) => ({
          modelId: model.id,
          scoreCount: count,
        })),
        leaders: standings.leaders.map(({ model, benchmark, score, participants }) => ({
          modelId: model.id,
          benchmarkId: benchmark.id,
          score,
          participants,
          asOfDate: model.scores[benchmark.id].asOfDate ?? null,
          verificationLevel:
            model.scores[benchmark.id].verificationLevel ??
            (model.scores[benchmark.id].verified ? "verified" : "unverified"),
        })),
      }),
      attribution: apiAttribution,
    },
    {
      lastModified: getLatestScoreDate(),
    },
  );
}
