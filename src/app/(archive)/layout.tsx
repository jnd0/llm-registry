import Link from "next/link";
import { getLatestScoreDate } from "@/lib/api";

export const metadata = { robots: { index: false, follow: true } };

export default function ResearchArchive({ children }: { children: React.ReactNode }) {
  return (
    <>
      <aside className="mb-8 rounded-xl border bg-card p-4 text-sm">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <strong>Research archive</strong>
          <span className="text-muted-foreground">
            Historical prices and benchmarks. Latest dated score {getLatestScoreDate()}.
          </span>
          <Link className="font-medium text-primary sm:ml-auto" href="/">
            Current API prices →
          </Link>
        </div>
        <nav className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-muted-foreground text-[13px] [&_a:hover]:text-primary">
          <Link href="/leaderboard">Leaderboard</Link>
          <Link href="/benchmarks">Benchmarks</Link>
          <Link href="/archive/compare">Compare scores</Link>
          <Link href="/explore">Explore</Link>
          <Link href="/about">Methodology</Link>
          <Link href="/api-docs">API docs</Link>
          <a href="https://artificialanalysis.ai/">Artificial Analysis ↗</a>
        </nav>
      </aside>
      {children}
    </>
  );
}
