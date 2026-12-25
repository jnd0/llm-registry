"use client";

import { useMemo } from "react";
import { useRankingQuery } from "@/hooks/use-ranking-query";
import { DataTable } from "@/components/dashboard/leaderboard";
import { parseLeaderboardQueryParams, queryLeaderboardModels } from "@/lib/leaderboard-query";
import { Benchmark, BenchmarkCategory, Model } from "@/types";

interface ClientCategoryLeaderboardProps {
  models: Model[];
  benchmarks: Benchmark[];
  activeCategory: BenchmarkCategory;
  activeCategorySlug: string;
}

export function ClientCategoryLeaderboard({
  models,
  benchmarks,
  activeCategory,
  activeCategorySlug,
}: ClientCategoryLeaderboardProps) {
  const searchParams = useRankingQuery();

  // Convert URLSearchParams to plain object
  const params = useMemo(() => {
    const plainParams: Record<string, string | undefined> = {};
    searchParams.forEach((value, key) => {
      plainParams[key] = value;
    });
    return plainParams;
  }, [searchParams]);

  // Parse query params (client-side)
  const queryParams = useMemo(
    () => parseLeaderboardQueryParams(params, benchmarks, { activeCategory }),
    [params, benchmarks, activeCategory]
  );

  // Filter/sort models (client-side with useMemo)
  const leaderboard = useMemo(
    () => queryLeaderboardModels(models, benchmarks, queryParams),
    [models, benchmarks, queryParams]
  );

  return (
    <DataTable
      data={leaderboard.rows}
      benchmarks={benchmarks}
      activeCategory={activeCategory}
      activeCategorySlug={activeCategorySlug}
      totalRows={leaderboard.total}
      currentPage={leaderboard.page}
      totalPages={leaderboard.totalPages}
      pageSize={leaderboard.pageSize}
      sortBy={leaderboard.sortBy}
      sortDir={leaderboard.sortDir}
      searchQuery={leaderboard.query}
      license={leaderboard.license}
      domain={leaderboard.domain}
      sourcesFilter={leaderboard.sources}
      verificationFilter={leaderboard.verification}
      coverageMode={leaderboard.coverageMode}
    />
  );
}
