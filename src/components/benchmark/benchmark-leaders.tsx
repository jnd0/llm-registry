import Link from "next/link";
import { researchPath } from "@/lib/model-links";
import type { categoryStandings } from "@/lib/stats";

type Leaders = ReturnType<typeof categoryStandings>["leaders"];

export function BenchmarkLeaders({ leaders }: { leaders: Leaders }) {
  const rows = leaders.map(({ benchmark, model, score, participants }) => (
    <div
      className="grid gap-1 border-t py-3 text-sm sm:grid-cols-[1fr_1fr_auto] sm:items-center sm:gap-4"
      key={benchmark.id + "/" + model.id}
    >
      <Link className="text-primary hover:underline" href={"/benchmark/" + benchmark.id}>
        {benchmark.name}
        <span className="block text-xs text-muted-foreground">{participants} models</span>
      </Link>
      <Link className="hover:underline" href={researchPath(model.id)}>
        {model.name}
      </Link>
      <strong className="font-mono">
        {score}
        {benchmark.unit ?? "%"}
        {model.scores[benchmark.id].sourceId === "artificial-analysis" ? "*" : ""}
      </strong>
    </div>
  ));
  // Keep ties together when collapsing long lists.
  const limit = leaders.findIndex((entry, i) => i >= 6 && entry.benchmark !== leaders[5].benchmark);
  return (
    <section className="surface-card rounded-xl p-5">
      <h2 className="text-xl font-semibold">Leaders by benchmark</h2>
      <p className="my-3 text-sm text-muted-foreground">
        Each test compares at least two base models with measured results. Ties share the lead.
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
