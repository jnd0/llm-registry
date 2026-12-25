import { researchPath } from "@/lib/model-links";
import { budgetCandidates } from "@/lib/benchmark-prices";
import { BenchmarkBudget } from "@/components/benchmark/benchmark-budget";
import { benchmarks, flattenedModels, variantIds, hasRanking } from "@/lib/registry-data";
import { getDomainForBenchmark } from "@/lib/domains";
import { categoryToSlug } from "@/lib/categories";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ExternalLink, ChevronRight } from "lucide-react";
import { BenchmarkInsights } from "@/components/benchmark/benchmark-insights";
import { SimilarBenchmarks } from "@/components/benchmark/similar-benchmarks";
import { ShareButton } from "@/components/benchmark/share-button";
import { siteName, siteUrl } from "@/lib/site";
import { safeExternalHref, toSafeJsonLd } from "@/lib/security";
import { BenchmarkClientComponents } from "@/components/benchmark/benchmark-client-components";

interface BenchmarkPageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  return benchmarks.map((benchmark) => ({
    id: benchmark.id,
  }));
}

export async function generateMetadata({ params }: BenchmarkPageProps): Promise<Metadata> {
  const { id } = await params;
  const benchmark = benchmarks.find((b) => b.id === id);
  
  if (!benchmark) {
    return {
      title: "Benchmark Not Found",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const hasScores = flattenedModels.some((model) => model.scores[id]?.score != null);
  const title = hasScores ? `${benchmark.name} Leaderboard` : `${benchmark.name} benchmark`;
  return {
    title,
    robots: { index: hasRanking(id), follow: true },
    description: benchmark.description,
    alternates: {
      canonical: `/benchmark/${benchmark.id}`,
    },
    openGraph: {
      title,
      description: benchmark.description,
      url: `${siteUrl}/benchmark/${benchmark.id}`,
      type: "article",
      images: [
        {
          url: `${siteUrl}/opengraph-image.png`,
          width: 1200,
          height: 630,
          alt: `${benchmark.name} - LLM Registry`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: benchmark.description,
      images: [`${siteUrl}/opengraph-image.png`],
    },
  };
}

export default async function BenchmarkPage({ params }: BenchmarkPageProps) {
  const { id } = await params;
  const benchmark = benchmarks.find((b) => b.id === id);

  if (!benchmark) {
    notFound();
  }

  const domain = getDomainForBenchmark(benchmark);
  const categorySlug = categoryToSlug(benchmark.category);
  const safeBenchmarkLink = safeExternalHref(benchmark.link);
  const safePaperUrl = safeExternalHref(benchmark.paperUrl);

  const modelsWithScores = flattenedModels
    .filter((model) => {
      const score = model.scores[benchmark.id]?.score;
      return score !== null && score !== undefined;
    })
    .map(model => ({ ...model, variants: undefined, scores: { [id]: model.scores[id] } }))
    .sort((a, b) => {
      const aScore = a.scores[benchmark.id]?.score ?? 0;
      const bScore = b.scores[benchmark.id]?.score ?? 0;
      return benchmark.higherIsBetter ? bScore - aScore : aScore - bScore;
    });

  const candidates = budgetCandidates(modelsWithScores, id, benchmark.unit);
  const scores = modelsWithScores.map((m) => m.scores[benchmark.id]?.score ?? 0);
  const sotaScore = scores[0] ?? 0;
  const margin = Number(Math.abs(sotaScore - scores[1]).toFixed(2));
  const gapUnit = benchmark.unit && benchmark.unit !== "%" ? benchmark.unit : "percentage points";
  const middle = Math.floor(scores.length / 2);
  const medianScore = scores.length % 2
    ? scores[middle]
    : scores.length ? (scores[middle - 1] + scores[middle]) / 2 : 0;
  const bestOpen = modelsWithScores.find((m) => m.isOpenSource);
  const bestOpenScore = bestOpen?.scores[benchmark.id]?.score ?? null;

  const asOfDates = modelsWithScores
    .map((m) => m.scores[benchmark.id]?.asOfDate)
    .filter((d): d is string => !!d);
  const asOfRange = asOfDates.length > 0 ? {
    min: asOfDates.sort()[0],
    max: asOfDates.sort()[asOfDates.length - 1],
  } : null;

  const benchmarkPageUrl = `${siteUrl}/benchmark/${benchmark.id}`;
  const benchmarkBreadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Leaderboard",
        item: `${siteUrl}/leaderboard`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Benchmarks",
        item: `${siteUrl}/benchmarks`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: benchmark.category,
        item: `${siteUrl}/leaderboard/${categorySlug}`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: benchmark.name,
        item: benchmarkPageUrl,
      },
    ],
  };

  const benchmarkDatasetJsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `${benchmark.name} leaderboard dataset`,
    description: `Scores, rankings, and provenance for the ${benchmark.name} benchmark in LLM Registry.`,
    url: benchmarkPageUrl,
    creator: {
      "@type": "Organization",
      name: siteName,
      url: siteUrl,
    },
    isAccessibleForFree: true,
    variableMeasured: benchmark.category,
    temporalCoverage: asOfRange ? `${asOfRange.min}/${asOfRange.max}` : undefined,
    distribution: {
      "@type": "DataDownload",
      contentUrl: `${siteUrl}/api/v1/scores?benchmarkId=${encodeURIComponent(benchmark.id)}`,
      encodingFormat: "application/json",
    },
  };

  const benchmarkArticleJsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: scores.length ? `${benchmark.name} benchmark leaderboard` : `${benchmark.name} benchmark`,
    description: benchmark.description,
    url: benchmarkPageUrl,
    author: {
      "@type": "Organization",
      name: siteName,
    },
    about: [benchmark.category, domain ?? "Benchmark"],
    dateModified: asOfRange?.max,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": benchmarkPageUrl,
    },
  };

  return (
    <div className="space-y-4">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toSafeJsonLd(benchmarkBreadcrumbJsonLd) }} />
      {scores.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toSafeJsonLd(benchmarkDatasetJsonLd) }} />
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toSafeJsonLd(benchmarkArticleJsonLd) }} />
      <nav className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/benchmarks" className="hover:text-foreground transition-colors">
          Benchmarks
        </Link>
        <ChevronRight className="h-3 w-3" />
        <Link href={`/leaderboard/${categorySlug}`} className="hover:text-foreground transition-colors">
          {benchmark.category}
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground font-medium">{benchmark.name}</span>
      </nav>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight break-words text-foreground">
              {benchmark.name}
            </h1>
            <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[10px] font-bold text-muted-foreground">
              {benchmark.id}
            </span>
            {domain && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                {domain}
              </span>
            )}
            <span className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-bold",
              benchmark.higherIsBetter 
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
            )}>
              {benchmark.higherIsBetter ? "Higher is better" : "Lower is better"}
            </span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
            {benchmark.description}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {safeBenchmarkLink && (
            <a
              href={safeBenchmarkLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-border/60 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted/50 transition-colors"
            >
              Website
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {safePaperUrl && (
            <a
              href={safePaperUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-border/60 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted/50 transition-colors"
            >
              Paper
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          <ShareButton />
        </div>
      </div>

      {scores.length >= 3 && (
        <section className="mb-5 text-sm leading-6 text-muted-foreground">
          <h2 className="text-lg font-semibold text-foreground">How to read these results</h2>
          <p>Across {scores.length} recorded results, the median is {Number(medianScore.toFixed(2))}{benchmark.unit ?? "%"}.{" "}
            <Link className="text-primary" href={researchPath(modelsWithScores[0].id)}>{modelsWithScores[0].name}</Link>{" "}
            recorded {sotaScore}{benchmark.unit ?? "%"}{modelsWithScores[0].scores[id].sourceId === "artificial-analysis" ? "*" : ""}{scores[1] === sotaScore ? ", tied for first" : ", ahead of " + modelsWithScores[1].name + " by " + margin + " " + gapUnit}.
            {" "}{asOfRange && asOfRange.min !== asOfRange.max && <>Dated results span {asOfRange.min} to {asOfRange.max}. </>}
            Compare source dates and test settings before treating small differences as meaningful.</p>
          {benchmark.category === "Coding" && <Link className="text-primary font-medium" href="/best-coding-model-under-100">Compare coding models by monthly budget →</Link>}
        </section>
      )}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="min-w-0 md:col-span-1 lg:col-span-2">
          {scores.length ? (
            <BenchmarkClientComponents
              benchmark={benchmark}
              models={modelsWithScores}
              variantIds={variantIds}
              sotaScore={sotaScore}
            />
          ) : (
            <section className="surface-card rounded-xl p-6 space-y-2">
              <h2 className="text-xl font-semibold tracking-tight">No results recorded yet</h2>
              <p className="text-muted-foreground">The registry has no model scores for {benchmark.name}.</p>
              <Link className="inline-block text-primary" href={`/leaderboard/${categorySlug}`}>
                Browse {benchmark.category} rankings →
              </Link>
            </section>
          )}
        </div>

        <div className="space-y-3">
          <BenchmarkBudget candidates={candidates} total={scores.length} />
          <div className="surface-card rounded-xl border border-border/40 p-3 sm:p-4">
            <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mb-3">
              Benchmark Info
            </h2>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Category</dt>
                <dd>
                  <Link 
                    href={`/leaderboard/${categorySlug}`}
                    className="font-medium text-foreground hover:text-primary transition-colors"
                  >
                    {benchmark.category}
                  </Link>
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Models Evaluated</dt>
                <dd className="font-mono text-foreground">{modelsWithScores.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Score Range</dt>
                <dd className="font-mono text-foreground">
                  {benchmark.minScore ?? 0} – {benchmark.maxScore} {benchmark.unit ?? "%"}
                </dd>
              </div>
              {asOfRange && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">As of</dt>
                  <dd className="font-mono text-foreground text-xs">
                    {asOfRange.min === asOfRange.max 
                      ? asOfRange.min 
                      : `${asOfRange.min} – ${asOfRange.max}`}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {scores.length > 0 && (
            <BenchmarkInsights
              models={modelsWithScores}
              benchmark={benchmark}
              sotaScore={sotaScore}
              medianScore={medianScore}
              bestOpen={bestOpen}
              bestOpenScore={bestOpenScore}
            />
          )}
        </div>
      </div>

      <SimilarBenchmarks currentBenchmark={benchmark} />
    </div>
  );
}
