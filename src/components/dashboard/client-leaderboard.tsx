"use client";

import { useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { RankingPreview } from "./ranking-preview";
import { DataTable } from "@/components/dashboard/leaderboard";
import { parseLeaderboardQueryParams, queryLeaderboardModels } from "@/lib/leaderboard-query";
import { Benchmark, Model } from "@/types";

interface ClientLeaderboardProps {
  models: Model[];
  benchmarks: Benchmark[];
}

function ClientLeaderboardInner({ models, benchmarks }: ClientLeaderboardProps) {
  const searchParams = useSearchParams();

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

export function ClientLeaderboard({ models, benchmarks }: ClientLeaderboardProps) {
  return (
    <Suspense fallback={<RankingPreview models={models} benchmarks={benchmarks} />}>
      <ClientLeaderboardInner models={models} benchmarks={benchmarks} />
    </Suspense>
  );
}
