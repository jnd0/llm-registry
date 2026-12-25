import Link from "next/link";
import { parseLeaderboardQueryParams, queryLeaderboardModels } from "@/lib/leaderboard-query";
import { calculateCategoryScore, calculateCoverage } from "@/lib/stats";
import type { Benchmark, BenchmarkCategory, Model } from "@/types";

export function RankingPreview({
  models,
  benchmarks,
  activeCategory,
}: {
  models: Model[];
  benchmarks: Benchmark[];
  activeCategory?: BenchmarkCategory;
}) {
  const params = parseLeaderboardQueryParams({ pageSize: "20" }, benchmarks, { activeCategory });
  const { rows } = queryLeaderboardModels(models, benchmarks, params);
  return (
    <section className="surface-card space-y-3 rounded-xl p-5" data-ranking-preview>
      <h2 className="font-semibold">{activeCategory ? activeCategory + " average" : "Benchmark coverage"}</h2>
      <p className="text-sm text-muted-foreground">Includes family estimates where available.</p>
      <ol className="list-inside list-decimal divide-y">
        {rows.map((model) => {
          const value = activeCategory
            ? calculateCategoryScore(model, benchmarks, activeCategory)
            : calculateCoverage(model, benchmarks);
          return (
            <li key={model.id} className="py-2">
              <Link href={"/model/" + model.id}>{model.name}</Link>
              <span className="float-right font-mono">{value == null ? "—" : value + "%"}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
