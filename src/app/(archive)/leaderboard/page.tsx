import { pageMetadata } from "@/lib/site";
import { Suspense } from "react";
import Link from "next/link";
import { ClientLeaderboard } from "@/components/dashboard/client-leaderboard";
import { DomainCards } from "@/components/dashboard/domain-cards";
import { benchmarks, models } from "@/lib/registry-data";
import { getLatestScoreDate } from "@/lib/api";

const title = "LLM benchmark leaderboard";
const description =
  "Rank language models by benchmark results and filter by capability, license, verification and score coverage. Check dated sources for every comparison.";
export const metadata = pageMetadata(title, description, "/leaderboard");

export default function Leaderboard() {
  const ranked = models.filter((m) => m.tier !== "discovered");
  return (
    <div className="space-y-7">
      <header className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-.055em]">
            Benchmark leaderboard<span className="text-primary">.</span>
          </h1>
          <p className="mt-3 text-muted-foreground">
            {ranked.length} curated models · {benchmarks.length} benchmarks · Latest dated score{" "}
            {getLatestScoreDate()}
          </p>
        </div>
        <Link
          href="/archive/compare"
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
