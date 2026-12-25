import Link from "next/link";
import { benchmarks, flattenedModels } from "@/lib/registry-data";
import { benchmarkResults, budgetCandidates } from "@/lib/benchmark-prices";
import { displayDate, isOffPeak, modelKey, modelPath, newestReleases, rateKey } from "@/lib/pricing";
import prices from "@/data/prices.json";
import { pageMetadata } from "@/lib/site";
import { CodingBudget } from "./coding-budget";

const title = "Best coding model for up to $100/month";
export const metadata = pageMetadata(
  title,
  "Compare SWE-bench Verified results with monthly API costs. Adjust your token volumes and budget, check score dates and see which releases lack results.",
  "/best-coding-model-under-100",
);

export default function Page() {
  const test = benchmarks.find((b) => b.id === "swe-bench-verified")!;
  const results = benchmarkResults(flattenedModels, test);
  const candidates = budgetCandidates(results, test.id, test.unit);
  const latest = candidates
    .map((c) => c.date)
    .filter((date): date is string => !!date)
    .sort()
    .at(-1);
  const priced = new Set(candidates.map((c) => c.key));
  const covered = new Set(prices.rates.filter((r) => priced.has(rateKey(r))).map(modelKey));
  const missing = newestReleases(
    prices.rates.filter((r) => !isOffPeak(r)),
    prices.checked,
  ).filter((r) => !covered.has(modelKey(r)) && (!latest || r.released! > latest));

  return (
    <article>
      <Link href="/leaderboard/coding" className="text-sm font-medium text-primary">
        ← Coding leaderboard
      </Link>
      <h1 className="my-4 text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
      <p className="max-w-3xl text-muted-foreground">
        Compare the percentage of GitHub issues resolved on{" "}
        <Link className="text-primary" href={"/benchmark/" + test.id}>
          SWE-bench Verified
        </Link>
        . The default workload is 10 million input and 2 million output tokens per month.
        For newer models rated on real agent sessions, see{" "}
        <Link className="text-primary underline underline-offset-2" href="/best-for/coding-agents">
          coding agents
        </Link>
        .
      </p>
      <p className="mt-3 text-sm font-medium">
        {candidates.length} of {results.length} results have eligible prices and scores.{" "}
        {latest
          ? "Latest dated result in this comparison · " + displayDate(latest)
          : "No dated results available."}
      </p>
      {missing.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-primary">
            {missing.length} newer releases without a comparable result
          </summary>
          <p className="mt-3 text-muted-foreground">
            These priced releases have no eligible match in this comparison. Missing results do not imply
            lower performance.
          </p>
          <ul className="mt-3 grid max-h-80 gap-x-8 overflow-y-auto pr-2 sm:grid-cols-2">
            {missing.map((r) => (
              <li key={rateKey(r)} className="border-t py-2">
                <Link className="flex justify-between gap-2 [overflow-wrap:anywhere] hover:underline" href={modelPath(r)}>
                  {r.name}
                  <span className="shrink-0 text-muted-foreground">{displayDate(r.released!)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
      <div className="mt-7">
        <CodingBudget candidates={candidates} />
      </div>
      <section className="mt-10 max-w-3xl space-y-3 text-sm text-muted-foreground">
        <h2 className="text-xl font-semibold text-foreground">How to compare these scores</h2>
        <p>
          We show the highest SWE-bench Verified score within your budget, including the exact limit. Results
          are verified or provider-reported. We exclude estimates, family proxies and community runs. Agents,
          tools and test settings vary. Expand a row for details and sources.
        </p>
        <p>
          Estimates use standard text rates on the listed host. Other providers may charge less. Tool use,
          caching, media, long contexts and taxes can change the bill.
        </p>
        {candidates.some((c) => c.aa) && (
          <a className="text-primary" href="https://artificialanalysis.ai/">
            * Artificial Analysis snapshot · 2026-02-16
          </a>
        )}
      </section>
    </article>
  );
}
