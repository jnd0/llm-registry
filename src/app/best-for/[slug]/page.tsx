import Link from "next/link";
import { notFound } from "next/navigation";
import { UseCaseGuide } from "@/components/best-for/use-case-guide";
import { SponsorLink } from "@/components/best-for/sponsor-link";
import { RateSource } from "@/components/rate-source";
import { arenaSource, findGuide, guides, priceOf, usesUpcomingRate } from "@/lib/best-for";
import { creditLink, displayDate, modelPath, providers } from "@/lib/pricing";
import { logos } from "@/lib/provider-logos";
import { toSafeJsonLd } from "@/lib/security";
import { pageMetadata, siteUrl } from "@/lib/site";
import { guideSponsor } from "@/lib/sponsorship";
import { guidePath } from "@/lib/use-cases";

export const dynamicParams = false;
export const generateStaticParams = () => guides.map(({ slug }) => ({ slug }));
type Props = { params: Promise<{ slug: string }> };

async function getGuide({ params }: Props) {
  const guide = findGuide((await params).slug);
  if (!guide) notFound();
  return guide;
}

export async function generateMetadata(props: Props) {
  const guide = await getGuide(props);
  const names = [...new Set([guide.picks.top, guide.picks.value].flatMap((p) => (p ? [priceOf(p.key).name] : [])))];
  return pageMetadata(
    "Best LLM for " + guide.title,
    `Compare models for ${guide.title} by rating and cost. Current picks include ${names.join(" and ")}. Set your own volume and budget.`,
    guidePath(guide.slug),
  );
}

export default async function GuidePage(props: Props) {
  const guide = await getGuide(props);
  const { data } = guide;
  const sponsor = guideSponsor(
    guide.slug,
    guides.map((g) => g.slug),
    process.env.USE_CASE_SPONSORS,
  );
  const pickedProviders = [...new Set(Object.values(guide.picks).flatMap((p) => (p ? [priceOf(p.key).provider] : [])))];
  const credits = pickedProviders.flatMap((id) => {
    const href = creditLink(id, "best-for-" + guide.slug);
    return href ? [{ id, href }] : [];
  });
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Best LLM for " + guide.title,
    itemListElement: [...new Set(guide.ranked.map((row) => row.key))].slice(0, 10).map((key, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: priceOf(key).name,
      url: siteUrl + modelPath(priceOf(key)),
    })),
  };
  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toSafeJsonLd(jsonLd) }} />
      <Link href="/best-for" className="text-sm font-medium text-primary">
        All use cases
      </Link>
      <header className="mb-6 mt-4">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Best LLM for {guide.title}</h1>
        <p className="mt-3 max-w-[70ch] text-muted-foreground">{guide.summary}</p>
      </header>
      <UseCaseGuide ranked={guide.ranked} agent={data.agent} title={guide.title} basis={guide.basis} logos={logos} />
      <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
        <p>
          Ratings from{" "}
          <a className="underline underline-offset-2 hover:text-primary" href={data.url}>
            Arena
          </a>
          , published <time dateTime={data.published}>{displayDate(data.published)}</time> as an{" "}
          <a className="underline underline-offset-2 hover:text-primary" href={arenaSource.url}>
            open dataset
          </a>{" "}
          under{" "}
          <a className="underline underline-offset-2 hover:text-primary" href={arenaSource.license}>
            CC BY 4.0
          </a>
          . We match models to API prices and choose the picks. Arena may have used a different host.
        </p>
        {guide.retired.length > 0 && (
          <p>Also rated highly, but retired by the provider: {guide.retired.join(", ")}.</p>
        )}
        {guide.missing.length > 0 && (
          <p>Also rated highly, but without a matching API price here: {guide.missing.join(", ")}.</p>
        )}
        <RateSource flash={usesUpcomingRate(guide.ranked)} />
      </div>
      {sponsor && <SponsorLink {...sponsor} />}

      <div className="mt-12 grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <section>
          <h2 className="text-xl font-semibold tracking-tight">Before you choose</h2>
          <ul className="mt-3 list-disc space-y-2.5 pl-5 text-[15px] leading-relaxed marker:text-primary">
            {guide.checks.map((check) => (
              <li key={check}>{check}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="text-xl font-semibold tracking-tight">What this ranking measures</h2>
          <p className="mt-3 text-[15px] leading-relaxed">{guide.measures}</p>
          {guide.second && (
            <>
              <h3 className="mt-5 font-semibold">A second opinion</h3>
              <p className="mt-1 text-[15px] leading-relaxed">
                <a className="text-primary underline underline-offset-2" href={guide.second.url}>
                  {guide.second.name}
                </a>{" "}
                uses a different method. On {displayDate(guide.second.asOf)}: {guide.second.result}
              </p>
            </>
          )}
        </section>
      </div>

      {credits.length > 0 && (
        <section className="mt-10 border-t pt-6">
          <h2 className="text-xl font-semibold tracking-tight">Lower the bill</h2>
          <p className="mt-2 text-[15px]">
            Startups can apply for credits from{" "}
            {credits.map(({ id, href }, i) => (
              <span key={id}>
                {i > 0 && " and "}
                <a className="text-primary underline underline-offset-2" href={href}>
                  {providers[id].name}
                </a>
              </span>
            ))}
            . These links go to StartupPerks, our related directory. They do not affect the ranking.
          </p>
        </section>
      )}

      <nav aria-label="Other use cases" className="mt-10 border-t pt-6">
        <h2 className="mb-3 text-xl font-semibold tracking-tight">Other use cases</h2>
        <div className="flex flex-wrap gap-2">
          {guides
            .filter((g) => g.slug !== guide.slug)
            .map((g) => (
              <Link
                key={g.slug}
                href={guidePath(g.slug)}
                className="rounded-lg border bg-card px-3 py-2 text-sm hover:border-primary"
              >
                {g.name}
              </Link>
            ))}
        </div>
      </nav>
    </article>
  );
}
