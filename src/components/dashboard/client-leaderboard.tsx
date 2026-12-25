"use client";

import { useMemo } from "react";
import { useRankingQuery } from "@/hooks/use-ranking-query";
import { DataTable } from "@/components/dashboard/leaderboard";
import { parseLeaderboardQueryParams, queryLeaderboardModels } from "@/lib/leaderboard-query";
import { Benchmark, Model } from "@/types";

interface ClientLeaderboardProps {
  models: Model[];
  benchmarks: Benchmark[];
}

export function ClientLeaderboard({ models, benchmarks }: ClientLeaderboardProps) {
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
    () => parseLeaderboardQueryParams(params, benchmarks),
    [params, benchmarks]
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
      activeCategory={null}
      activeCategorySlug={null}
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
