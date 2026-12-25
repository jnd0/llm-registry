import Link from "next/link";
import { RateSource } from "@/components/rate-source";
import { arenaSource, defaultMonthly, guides, priceOf, usesUpcomingRate } from "@/lib/best-for";
import { effortLabel, type PickKind, type Ranked } from "@/lib/picks";
import { displayDate, modelPath, money } from "@/lib/pricing";
import { pageMetadata } from "@/lib/site";
import { guidePath } from "@/lib/use-cases";

export const metadata = pageMetadata(
  "Best LLM by use case",
  "See which language model to use for frontend, coding agents, legal, biotech, healthcare, finance, writing and everyday work, with API costs.",
  "/best-for",
);

const columns: [PickKind, string][] = [
  ["top", "Top rated"],
  ["value", "Best value"],
  ["open", "Open weights"],
];

function Pick({ pick }: { pick?: Ranked }) {
  if (!pick) return <>None ranked</>;
  const rate = priceOf(pick.key);
  return (
    <>
      <Link href={modelPath(rate)} className="font-medium hover:underline">
        {rate.name}
      </Link>
      <span className="block text-sm text-muted-foreground">
        {pick.taskCost ? money(pick.taskCost) + " per task" : money(defaultMonthly(pick.key)) + " per month"}
        {pick.taskCost && pick.effort ? ", " + effortLabel(pick.effort) : ""}
      </span>
    </>
  );
}

export default function BestForPage() {
  const latest = guides.map((g) => g.data.published).sort().at(-1)!;
  return (
    <article>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Best LLM by use case</h1>
      <p className="mb-8 mt-3 max-w-[70ch] text-muted-foreground">
        Start with the job, then weigh quality against cost. Open a use case to set your own volume and budget, and to
        see what the ranking leaves out.
      </p>
      <table className="block w-full md:table">
        <thead className="hidden border-b text-left text-sm text-muted-foreground md:table-header-group">
          <tr className="[&_th]:pb-3 [&_th]:pr-6 [&_th]:font-medium">
            <th scope="col">Use case</th>
            {columns.map(([kind, label]) => (
              <th key={kind} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="block divide-y md:table-row-group">
          {guides.map((guide) => (
            <tr key={guide.slug} className="block py-5 md:table-row md:[&>*]:py-4 md:[&>*]:pr-6 md:[&>*]:align-top">
              <th scope="row" className="block text-left font-normal md:table-cell md:w-[36%]">
                <Link
                  href={guidePath(guide.slug)}
                  className="text-lg font-semibold tracking-tight text-primary hover:underline"
                >
                  {guide.name}
                </Link>
                <span className="block text-sm text-muted-foreground">{guide.summary}</span>
              </th>
              {columns.map(([kind, label]) => (
                <td key={kind} className="mt-3 grid grid-cols-[7.5rem_1fr] md:mt-0 md:table-cell">
                  <span className="text-sm text-muted-foreground md:hidden">{label}</span>
                  <span>
                    <Pick pick={guide.picks[kind]} />
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <section className="mt-10 max-w-[75ch] space-y-3 border-t pt-6 text-sm text-muted-foreground">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">How picks are made</h2>
        <p>
          Top rated has the highest Arena rating among models with a matching API price. Best value is the cheapest of
          the ten highest rated. Open weights is the best rated model you can host yourself. Check its licence before
          commercial use.
        </p>
        <p>
          Monthly costs assume 10 million input and 2 million output tokens. Agent costs are Arena’s median per
          completed task. Ratings reflect what people preferred, not verified accuracy, and margins of
          error often overlap near the top. No provider or sponsor can pay for a pick.
        </p>
        <p>
          Ratings from{" "}
          <a className="text-primary underline underline-offset-2" href={arenaSource.url}>
            Arena’s open dataset
          </a>
          , latest <time dateTime={latest}>{displayDate(latest)}</time>, under{" "}
          <a className="text-primary underline underline-offset-2" href={arenaSource.license}>
            CC BY 4.0
          </a>
          .
        </p>
        <RateSource flash={usesUpcomingRate(guides.flatMap((g) => columns.map(([kind]) => g.picks[kind])))} />
      </section>
    </article>
  );
}
