import { Suspense } from "react";
import Link from "next/link";
import { ClientLeaderboard } from "@/components/dashboard/client-leaderboard";
import { DomainCards } from "@/components/dashboard/domain-cards";
import { benchmarks, models } from "@/lib/registry-data";
import { getLatestScoreDate } from "@/lib/api";

export const metadata = { title: "LLM benchmark leaderboard", alternates: { canonical: "/leaderboard" } };

export default function Leaderboard() {
  const ranked = models.filter((m) => m.tier !== "discovered");
  return (
    <div className="space-y-7">
      <header className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight">Benchmark leaderboard</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {ranked.length} curated models · {benchmarks.length} benchmarks · Latest dated score{" "}
            {getLatestScoreDate()}
          </p>
        </div>
        <Link
          href="/compare"
          className="rounded-lg bg-primary text-primary-foreground px-4 py-2 font-medium text-sm"
        >
          Compare models →
        </Link>
      </header>
      <Suspense fallback={<p>Loading scores…</p>}>
        <ClientLeaderboard benchmarks={benchmarks} models={ranked} />
      </Suspense>
      <DomainCards />
      <div className="flex gap-5 text-sm text-primary">
        <a href="/api/v1/export">Export scores</a>
        <Link href="/about">Methodology</Link>
      </div>
    </div>
  );
}
