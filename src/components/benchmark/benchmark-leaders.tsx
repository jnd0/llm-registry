import Link from "next/link";
import { researchPath } from "@/lib/model-links";
import { displayDate } from "@/lib/pricing";
import type { categoryStandings } from "@/lib/stats";

type Leaders = ReturnType<typeof categoryStandings>["leaders"];

export function BenchmarkLeaders({ leaders }: { leaders: Leaders }) {
  const rows = leaders.map(({ benchmark, model, score, participants }) => {
    const entry = model.scores[benchmark.id];
    const evidence =
      entry.verificationLevel === "third_party"
        ? "Third-party"
        : entry.verificationLevel === "provider"
          ? "Provider"
          : entry.verificationLevel === "community"
            ? "Community"
            : entry.verified
              ? "Verified"
              : "Unverified";
    return (
      <div
        className="grid gap-1 border-t py-3 text-sm sm:grid-cols-[1fr_1fr_auto] sm:items-center sm:gap-4"
        data-leader={benchmark.id}
        key={benchmark.id + "/" + model.id}
      >
        <Link className="text-primary hover:underline" href={"/benchmark/" + benchmark.id}>
          {benchmark.name}
          <span className="block text-xs text-muted-foreground">{participants} model families</span>
        </Link>
        <Link className="hover:underline" href={researchPath(model.id)}>
          {model.name}
          <span className="block text-xs text-muted-foreground">
            {evidence} · {entry.asOfDate ? displayDate(entry.asOfDate) : "Undated"}
          </span>
        </Link>
        <strong className="font-mono">
          {score}
          {benchmark.unit ?? "%"}
          {entry.sourceId === "artificial-analysis" ? "*" : ""}
        </strong>
      </div>
    );
  });
  // Keep ties together when collapsing long lists.
  const limit = leaders.findIndex((entry, i) => i >= 6 && entry.benchmark !== leaders[5].benchmark);
  return (
    <section className="surface-card rounded-xl p-5">
      <h2 className="text-xl font-semibold">Leaders by benchmark</h2>
      <p className="my-3 text-sm text-muted-foreground">
        Each test compares the best measured result from each model family. At least two families must have
        results. Ties share the lead.
      </p>
      {!rows.length && <p>No tests have enough measured results yet.</p>}
      {limit === -1 ? (
        rows
      ) : (
        <>
          {rows.slice(0, limit)}
          <details>
            <summary className="cursor-pointer py-2 text-sm font-medium text-primary">
              More benchmark leaders
            </summary>
            {rows.slice(limit)}
          </details>
        </>
      )}
      {leaders.some(
        ({ model, benchmark }) => model.scores[benchmark.id].sourceId === "artificial-analysis",
      ) && (
        <a className="text-sm text-primary" href="https://artificialanalysis.ai/">
          * Artificial Analysis · 2026-02-16
        </a>
      )}
    </section>
  );
}
