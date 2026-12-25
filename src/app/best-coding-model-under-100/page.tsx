import Link from "next/link";
import { benchmarks, models } from "@/lib/registry-data";
import { categoryStandings, measured } from "@/lib/stats";
import { standardDeployment } from "@/lib/benchmark-prices";
import { rateKey } from "@/lib/pricing";
import { pageMetadata } from "@/lib/site";
import { CodingBudget } from "./coding-budget";

export const metadata = pageMetadata(
  "Best coding model under $100/month",
  "Compare measured coding benchmarks with API costs for your own workload. Change the budget and token volumes to find a model that fits.",
  "/best-coding-model-under-100",
);

export default function Page() {
  const coding = benchmarks.filter((b) => b.category === "Coding");
  const { ranked } = categoryStandings(models, coding);
  const candidates = ranked.flatMap(({ model, average }) => {
    const rate = standardDeployment(model.id);
    if (!rate || average === null) return [];
    const tests = coding.flatMap((b) => {
      const value = measured(model, b.id);
      if (value === null) return [];
      return [
        {
          id: b.id,
          name: b.name,
          result: value + (b.unit ?? "%"),
          aa: model.scores[b.id].sourceId === "artificial-analysis",
        },
      ];
    });
    return [{ key: rateKey(rate), average, tests }];
  });
  return (
    <article>
      <Link href="/leaderboard/coding" className="text-sm font-medium text-primary">
        ← Coding leaderboard
      </Link>
      <h1 className="my-4 text-4xl font-semibold tracking-tight sm:text-5xl">
        Best coding model under $100/month
      </h1>
      <p className="mb-8 max-w-3xl text-muted-foreground">
        Start with 10 million input and 2 million output tokens per month. Adjust the workload to see which
        models fit your budget.
      </p>
      <CodingBudget candidates={candidates} />
      <section className="mt-10 max-w-3xl space-y-3 text-sm text-muted-foreground">
        <h2 className="text-xl font-semibold text-foreground">How to compare these scores</h2>
        <p>
          Each model has at least three measured coding scores and a standard API price. We normalize each
          result to 100 and average them with equal weight. Models may cover different tests. Expand a row to
          check which tests contributed.
        </p>
        <p>
          These are estimates for text tokens. Tool use, caching, media, long-context pricing and taxes can
          change the bill. For a single shared test, compare{" "}
          <Link className="text-primary" href="/benchmark/swe-bench-verified">
            SWE-bench Verified
          </Link>
          .
        </p>
        <a className="text-primary" href="https://artificialanalysis.ai/">
          * Artificial Analysis snapshot · 2026-02-16
        </a>
      </section>
    </article>
  );
}
