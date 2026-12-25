import { RateSource } from "@/components/rate-source";
import { matchesBenchmark, modelPath } from "@/lib/pricing";
import prices from "@/data/prices.json";
import { flattenedModels, benchmarks, findModel, findParentModel, models, sources } from "@/lib/registry-data";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, normalizeScore } from "@/lib/stats";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Cpu, ShieldCheck, AlertTriangle, Layers, Zap, ChevronRight, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getProviderTheme } from "@/lib/provider-identity";
import { ModelFamilyCompare } from "@/components/dashboard/model-compare-selector";
import { ShareButton } from "@/components/benchmark/share-button";
import { siteName, siteUrl } from "@/lib/site";
import { safeExternalHref, toSafeJsonLd } from "@/lib/security";
import { CapabilityBadges } from "@/components/model/capability-icon";
import { FamilyBadge } from "@/components/model/family-badge";
import { TierBadge, ScoreCount } from "@/components/ui/tier-badge";

const sourceMap = new Map(sources.map((source) => [source.id, source]));

function getHostLabel(url?: string | null) {
  if (!url) return "Unknown source";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Unknown source";
  }
}

function getVerificationLabel(level?: string, verified?: boolean) {
  if (level === "third_party") return "Third-party";
  if (level === "provider") return "Provider";
  if (level === "community") return "Community";
  if (level === "estimated") return "Estimated";
  return verified ? "Verified" : "Unverified";
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  return flattenedModels.filter((model) => model.tier !== "discovered").map((model) => ({
    id: model.id,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const model = findModel(id);

  if (!model) {
    return {
      title: "Model",
      description: "Model details and benchmark performance.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const description = `${model.name} by ${model.provider}: pricing, specs, and benchmark-level provenance in LLM Registry.`;

  return {
    title: model.name,
    description,
    alternates: {
      canonical: `/model/${model.id}`,
    },
    openGraph: {
      title: `${model.name} by ${model.provider}`,
      description,
      url: `${siteUrl}/model/${model.id}`,
      type: "article",
      images: [
        {
          url: `${siteUrl}/opengraph-image.png`,
          width: 1200,
          height: 630,
          alt: `${model.name} - LLM Registry`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${model.name} by ${model.provider}`,
      description,
      images: [`${siteUrl}/opengraph-image.png`],
    },
  };
}

export default async function ModelPage({ params }: PageProps) {
  const { id } = await params;
  const model = findModel(id);

  if (!model) return notFound();

  const parentModel = findParentModel(model.id);
  const siblings = parentModel?.variants?.filter((v) => v.id !== model.id) ?? [];

  const familyBase = parentModel ?? model;
  const familyVariants = familyBase.variants ?? [];
  const fullFamily = [
    { id: familyBase.id, name: familyBase.name },
    ...familyVariants.map(v => ({ id: v.id, name: v.name }))
  ];

  const scoreEntries = Object.values(model.scores);
  const providerSourceId = scoreEntries.find((entry) => entry.sourceId)?.sourceId;
  const providerSource = providerSourceId ? sourceMap.get(providerSourceId) : undefined;
  const providerUrl = providerSource?.url;
  const safeProviderUrl = safeExternalHref(providerUrl);
  const safeModelUrl = safeExternalHref(model.modelUrl);
  const safeModelCardUrl = safeExternalHref(model.modelCardUrl);
  const latestAsOf = scoreEntries
    .map((entry) => entry.asOfDate)
    .filter((date): date is string => Boolean(date))
    .sort()
    .at(-1);

  const rate = prices.rates.find((rate) => matchesBenchmark(rate, model));
  const calculator = rate ? modelPath(rate) : "/";
  const providerTheme = getProviderTheme(model.provider);

  const moduleSpecs = [
    {
      id: "context",
      label: "Context Window",
      value:
        model.specs.contextWindow >= 1000000
          ? `${(model.specs.contextWindow / 1000000).toFixed(1)}M`
          : `${(model.specs.contextWindow / 1000).toFixed(0)}k`,
      footnote: "tokens",
      icon: Layers,
      accent: "text-primary",
    },
    ...(model.specs.maxOutputTokens
      ? [
          {
            id: "output-tokens",
            label: "Max Output",
            value:
              model.specs.maxOutputTokens >= 1000000
                ? `${(model.specs.maxOutputTokens / 1000000).toFixed(1)}M`
                : `${(model.specs.maxOutputTokens / 1000).toFixed(0)}k`,
            footnote: "tokens",
            icon: Zap,
            accent: "text-violet-700 dark:text-violet-300",
          } as const
        ]
      : []),
    {
      id: "input",
      label: rate ? "API input cost" : "Snapshot input cost",
      value: formatCurrency(rate?.input ?? model.specs.pricing.input),
      footnote: "per 1M tokens",
      icon: Zap,
      accent: "text-emerald-700 dark:text-emerald-300",
    },
    {
      id: "output",
      label: rate ? "API output cost" : "Snapshot output cost",
      value: formatCurrency(rate?.output ?? model.specs.pricing.output),
      footnote: "per 1M tokens",
      icon: Zap,
      accent: "text-emerald-700 dark:text-emerald-300",
    },
    ...(model.specs.pricing.cacheInput || model.specs.pricing.cacheOutput
      ? [
          {
            id: "cache",
            label: "Cache Cost",
            value: `${formatCurrency(model.specs.pricing.cacheInput || 0)} / ${formatCurrency(model.specs.pricing.cacheOutput || 0)}`,
            footnote: "read / write per 1M",
            icon: Cpu,
            accent: "text-blue-700 dark:text-blue-300",
          } as const
        ]
      : []),
    ...(model.specs.pricing.reasoning
      ? [
          {
            id: "reasoning",
            label: "Reasoning Cost",
            value: formatCurrency(model.specs.pricing.reasoning),
            footnote: "per 1M tokens",
            icon: Brain,
            accent: "text-purple-700 dark:text-purple-300",
          } as const
        ]
      : []),
    {
      id: "params",
      label: "Parameters",
      value: model.specs.parameters,
      footnote: "model footprint",
      icon: Cpu,
      accent: "text-sky-700 dark:text-sky-300",
    },
  ] as const;

  const compareCandidates = models
    .filter((entry) => entry.id !== model.id)
    .slice(0, 3);

  const modalityTags = Array.from(
    new Set([...(model.modalities?.input ?? []), ...(model.modalities?.output ?? []), ...model.capabilities])
  ).slice(0, 4);

  const modelPageUrl = `${siteUrl}/model/${model.id}`;
  const reportIssueUrl = `https://github.com/jnd0/llm-registry/issues/new?title=${encodeURIComponent(
    `Data inaccuracy: ${model.name}`
  )}&body=${encodeURIComponent(
    `Model: ${model.name}\nProvider: ${model.provider}\nPage: ${modelPageUrl}\n\nDescribe the inaccuracy:\n`
  )}`;
  const scoredBenchmarkCount = scoreEntries.filter((entry) => entry.score !== null && entry.score !== undefined).length;
  const modelBreadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: siteName,
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Leaderboard",
        item: `${siteUrl}/leaderboard`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: model.name,
        item: modelPageUrl,
      },
    ],
  };

  const modelEntityJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: model.name,
    applicationCategory: "AIModel",
    operatingSystem: "Cloud",
    datePublished: model.releaseDate,
    url: modelPageUrl,
    creator: {
      "@type": "Organization",
      name: model.provider,
    },
    featureList: modalityTags,
    additionalProperty: [
      {
        "@type": "PropertyValue",
        name: "Context window",
        value: `${model.specs.contextWindow}`,
      },
      {
        "@type": "PropertyValue",
        name: "Parameters",
        value: model.specs.parameters,
      },
      {
        "@type": "PropertyValue",
        name: "Benchmarks with scores",
        value: `${scoredBenchmarkCount}`,
      },
    ],
  };

  const modelDatasetJsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `${model.name} benchmark scores`,
    description: `Benchmark-level scores and provenance metadata for ${model.name}.`,
    url: modelPageUrl,
    creator: {
      "@type": "Organization",
      name: siteName,
      url: siteUrl,
    },
    isAccessibleForFree: true,
    distribution: {
      "@type": "DataDownload",
      contentUrl: `${siteUrl}/api/v1/scores?modelId=${encodeURIComponent(model.id)}`,
      encodingFormat: "application/json",
    },
  };

  return (
    <div className="animate-in fade-in duration-700 space-y-4 pb-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toSafeJsonLd(modelBreadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toSafeJsonLd(modelEntityJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toSafeJsonLd(modelDatasetJsonLd) }} />
      <nav className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/leaderboard" className="hover:text-foreground transition-colors">
          Leaderboard
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground font-medium">{model.name}</span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/leaderboard" className="group inline-flex items-center gap-2 text-sm font-mono tracking-[0.1em] text-muted-foreground transition-colors hover:text-primary sm:hidden">
          <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-1" />
          Back
        </Link>
        <div className="flex flex-wrap gap-4 items-center text-sm text-primary font-medium">
          {rate && <RateSource flash={rate.provider === "google" && rate.id.includes("flash") && rate.input === 1.5} />}
          <Link href={calculator}>{rate ? "View current pricing" : "Browse current models"} →</Link>
        </div>
        <ShareButton />
      </div>

      <section className="relative overflow-hidden rounded-2xl border border-border bg-card/50 px-5 py-6 sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_100%_0%,color-mix(in_oklab,var(--primary)_10%,transparent),transparent_50%)]" />
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-3xl space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={`rounded-full px-3 py-0.5 font-bold text-[10px] uppercase tracking-widest ${providerTheme.border} ${providerTheme.bg} ${providerTheme.text}`}
              >
                {model.provider}
              </Badge>
              {model.family && (
                <FamilyBadge family={model.family} size="sm" showLink={false} />
              )}
              <TierBadge tier={model.tier || 'verified'} size="sm" />
              {model.isOpenSource && (
                <Badge variant="outline" className="rounded-full border-emerald-500/20 bg-emerald-500/10 px-3 py-0.5 font-bold text-[10px] uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                  Open Weights
                </Badge>
              )}
              {model.status && (
                <Badge
                  variant="outline"
                  className={`rounded-full px-3 py-0.5 font-bold text-[10px] uppercase tracking-widest ${
                    model.status === "deprecated"
                      ? "border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-400"
                      : model.status === "beta"
                      ? "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                      : model.status === "alpha"
                      ? "border-purple-500/20 bg-purple-500/10 text-purple-700 dark:text-purple-400"
                      : "border-green-500/20 bg-green-500/10 text-green-700 dark:text-green-400"
                  }`}
                >
                  {model.status}
                </Badge>
              )}
              <ScoreCount scoreCount={scoredBenchmarkCount} hasScores={scoredBenchmarkCount > 0} />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-5xl">
                {model.name}
              </h1>
              {model.apiSupport && (
                <CapabilityBadges apiSupport={model.apiSupport} modalities={model.modalities} />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]">
                Released {model.releaseDate}
              </span>
              <span className="hidden h-3 w-px bg-border sm:inline-block" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]">
                {model.specs.parameters} Architecture
              </span>
              {model.trainingCutoff && (
                <>
                  <span className="hidden h-3 w-px bg-border sm:inline-block" />
                  <div className="flex items-center gap-1.5" title="Training data cutoff">
                    <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground/60" />
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]">
                      Training: {model.trainingCutoff}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <ModelFamilyCompare currentModelId={model.id} family={fullFamily} />
              {safeProviderUrl && (
                <Button asChild variant="outline" size="sm" className="h-9 rounded-full border-emerald-500/30 bg-emerald-500/5 px-4 text-[11px] font-bold uppercase tracking-wider text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300">
                  <a href={safeProviderUrl} target="_blank" rel="noreferrer">
                    <ShieldCheck className="mr-2 h-3.5 w-3.5" />
                    Verified
                  </a>
                </Button>
              )}
              {safeModelUrl && (
                <Button asChild variant="outline" size="sm" className="h-9 rounded-full px-4 text-[11px] font-bold uppercase tracking-wider">
                  <a href={safeModelUrl} target="_blank" rel="noreferrer">
                    Official
                  </a>
                </Button>
              )}
              <Button asChild size="sm" className="h-9 rounded-full px-5 text-[11px] font-bold uppercase tracking-wider shadow-lg shadow-primary/20">
                {safeModelCardUrl ? (
                  <a href={safeModelCardUrl} target="_blank" rel="noreferrer">
                    Model Card
                  </a>
                ) : (
                  <Link href="/about">
                    Model Card
                  </Link>
                )}
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-muted/30 p-5 min-w-[200px]">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground/60">
              Latest Data
            </p>
            <p className="mt-3 font-mono text-sm font-bold text-foreground">
              {latestAsOf ?? "Unknown"}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-7">
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {moduleSpecs.map((module) => {
              const Icon = module.icon;

              return (
                <section key={module.id} className="data-module group relative overflow-hidden rounded-xl p-5">
                  <div className="absolute right-3 top-3 text-muted/20 transition-colors group-hover:text-muted/30 dark:text-muted/10 dark:group-hover:text-muted/20">
                    <Icon className="h-10 w-10" />
                  </div>

                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                    {module.label}
                  </p>
                  <p className={`mt-3 text-4xl font-display text-5xl font-bold tracking-[-0.03em] ${module.accent}`}>
                    {module.value}
                  </p>
                  <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground/80">
                    {module.footnote}
                  </p>
                </section>
              );
            })}
          </div>

          {parentModel && (
            <section className="space-y-6">
              <div className="flex items-center justify-between border-b border-border/40 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                    <Layers className="h-4 w-4 text-primary" />
                  </div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">Base Model</h2>
                </div>
              </div>
              <Link
                href={`/model/${parentModel.id}`}
                className="group relative flex items-center justify-between overflow-hidden rounded-2xl border border-border/50 bg-card/30 p-5 transition-all hover:border-primary/40 hover:bg-muted/30"
              >
                <div className="space-y-1.5">
                  <h3 className="font-display text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                    {parentModel.name}
                  </h3>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
                    Primary Model Identifier
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-primary/60 opacity-0 transition-opacity group-hover:opacity-100">
                    View Primary
                  </span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted/50 transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                    <ArrowLeft className="h-4 w-4 rotate-180" />
                  </div>
                </div>
              </Link>
            </section>
          )}

          {model.variants && model.variants.length > 0 && (
            <section className="space-y-6">
              <div className="flex items-center justify-between border-b border-border/40 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/10">
                    <Layers className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  </div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">Model Variants</h2>
                </div>
                <div className="flex items-center gap-3">
                  <Button asChild variant="ghost" size="sm" className="h-7 rounded-full px-3 text-[10px] font-bold uppercase tracking-wider text-primary hover:bg-primary/5">
                    <Link href={`/archive/compare?models=${[model.id, ...model.variants.map(v => v.id)].join(",")}`}>
                      Compare All
                    </Link>
                  </Button>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50">
                    {model.variants.length} Variants Available
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {model.variants.map((variant) => (
                  <Link
                    key={variant.id}
                    href={`/model/${variant.id}`}
                    className="group relative flex items-center justify-between overflow-hidden rounded-2xl border border-border/50 bg-card/30 p-5 transition-all hover:border-primary/40 hover:bg-muted/30"
                  >
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                        {variant.name}
                      </h3>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
                          {variant.specs.parameters}
                        </span>
                        <span className="h-1 w-1 rounded-full bg-border" />
                        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
                          {variant.releaseDate}
                        </span>
                      </div>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted/50 transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                      <ExternalLink className="h-4 w-4" />
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {siblings.length > 0 && (
            <section className="space-y-6">
              <div className="flex items-center justify-between border-b border-border/40 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10">
                    <Layers className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">Related Variants</h2>
                </div>
                {parentModel && (
                  <Button asChild variant="ghost" size="sm" className="h-7 rounded-full px-3 text-[10px] font-bold uppercase tracking-wider text-primary hover:bg-primary/5">
                    <Link href={`/archive/compare?models=${[parentModel.id, ...parentModel.variants!.map(v => v.id)].join(",")}`}>
                      Compare Family
                    </Link>
                  </Button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {siblings.map((sibling) => (
                  <Link
                    key={sibling.id}
                    href={`/model/${sibling.id}`}
                    className="group relative flex items-center justify-between overflow-hidden rounded-2xl border border-border/50 bg-card/30 p-5 transition-all hover:border-primary/40 hover:bg-muted/30"
                  >
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                        {sibling.name}
                      </h3>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
                          {sibling.specs.parameters}
                        </span>
                      </div>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted/50 transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                      <ExternalLink className="h-4 w-4" />
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <div className="space-y-7 pt-1.5">
            <div className="flex items-center gap-4 border-b border-border/30 pb-4">
              <div className="rounded-md bg-primary/10 p-2">
                <Zap className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground">Benchmark Provenance</h2>
                <p className="mt-1 font-mono text-sm uppercase tracking-[0.1em] text-muted-foreground">
                  Performance Analysis // Verified Benchmarks
                </p>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {benchmarks.map((benchmark) => {
                const scoreData = model.scores[benchmark.id];
                if (!scoreData || scoreData.score === null) return null;

                const scoreRatio = Math.max(0, Math.min(1, normalizeScore(scoreData.score, benchmark) / 100));
                const isHigh = scoreRatio >= 0.85;
                const isMed = scoreRatio >= 0.7;

                const source = scoreData.sourceId ? sourceMap.get(scoreData.sourceId) : undefined;
                const sourceUrl = safeExternalHref(scoreData.sourceUrl ?? source?.url ?? benchmark.link);
                const sourceLabel = source?.name ?? getHostLabel(sourceUrl);
                const verificationLabel = getVerificationLabel(scoreData.verificationLevel, scoreData.verified);
                const isArtificialAnalysis = scoreData.sourceId === "artificial-analysis";

                const scoreColor = isHigh ? "text-foreground" : isMed ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400";
                const fillColor = isHigh ? "bg-foreground/85" : isMed ? "bg-foreground/65" : "bg-foreground/45";

                return (
                  <article key={benchmark.id} className="data-module group relative rounded-lg p-5 transition-transform duration-300 hover:-translate-y-0.5">
                    <div className="mb-5 flex items-start justify-between gap-3">
                      <Link
                        href={`/benchmark/${benchmark.id}`}
                        className="max-w-[72%] font-mono text-sm font-semibold tracking-[0.06em] text-muted-foreground transition-colors hover:text-primary group-hover:text-foreground"
                      >
                        {benchmark.name}
                      </Link>
                      <Badge variant="secondary" className="rounded border-border bg-secondary px-1.5 py-0.5 font-mono text-[11px] tracking-[0.06em] text-muted-foreground">
                        {benchmark.category}
                      </Badge>
                    </div>

                    <div className="mb-4 flex items-end gap-3">
                      <span className={`origin-left font-display text-5xl font-bold tracking-[-0.03em] transition-transform group-hover:scale-105 ${scoreColor}`}>
                        {scoreData.score}
                        {isArtificialAnalysis ? "*" : ""}
                      </span>
                      <span className="mb-1.5 font-mono text-[11px] tracking-[0.06em] text-muted-foreground/55">/ {benchmark.maxScore}</span>
                    </div>

                    <div className="mb-5 h-2 overflow-hidden rounded-full border border-border bg-muted">
                      <div className={`h-full ${fillColor}`} style={{ width: `${Math.max(4, scoreRatio * 100)}%` }} />
                    </div>

                    <div className="space-y-2 border-t border-border/60 pt-4">
                      {scoreData.verified ? (
                        <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-emerald-700 dark:text-emerald-300">
                          <ShieldCheck className="h-3 w-3" />
                          <span>{verificationLabel}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-amber-700 dark:text-amber-300">
                          <AlertTriangle className="h-3 w-3" />
                          <span>{verificationLabel}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
                        <span>Last Verified: {scoreData.asOfDate ?? "Unknown Date"}</span>
                        {sourceUrl ? (
                          <a href={sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                            {sourceLabel} <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span>{sourceLabel}</span>
                        )}
                      </div>
                    </div>

                    <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                      {benchmark.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </div>

        <aside className="space-y-3 lg:pt-1">
          <section className="surface-card sticky top-20 rounded-2xl p-5">
            <h3 className="font-display text-3xl font-bold tracking-tight text-foreground">Metadata</h3>
            <div className="mt-4 space-y-3 border-t border-border pt-4 text-sm">
              <div>
                <p className="label-eyebrow">License</p>
                <p className="mt-1 font-medium text-foreground">{model.isOpenSource ? "Open Weights" : "Proprietary"}</p>
              </div>
              <div>
                <p className="label-eyebrow">Context Window</p>
                <p className="mt-1 font-medium text-foreground">{model.specs.contextWindow.toLocaleString()} tokens</p>
              </div>
              <div>
                <p className="label-eyebrow">{rate ? "API input cost" : "Snapshot input cost"}</p>
                <p className="mt-1 font-medium text-foreground">{formatCurrency(rate?.input ?? model.specs.pricing.input)} / 1M tokens</p>
              </div>
              <div>
                <p className="label-eyebrow">{rate ? "API output cost" : "Snapshot output cost"}</p>
                <p className="mt-1 font-medium text-foreground">{formatCurrency(rate?.output ?? model.specs.pricing.output)} / 1M tokens</p>
              </div>
              <div>
                <p className="label-eyebrow">Modality</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {modalityTags.length > 0 ? (
                    modalityTags.map((tag) => (
                      <span key={tag} className="chip-pill rounded-md px-2 py-1 text-[11px] font-mono uppercase tracking-[0.08em] text-muted-foreground">
                        {tag}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-muted-foreground">Not specified</span>
                  )}
                </div>
              </div>
            </div>

            <Button asChild variant="outline" className="mt-5 h-10 w-full">
              <a
                href={reportIssueUrl}
                target="_blank"
                rel="noreferrer"
              >
                Report Inaccuracy
              </a>
            </Button>
          </section>

          <section className="surface-card rounded-2xl p-5">
            <h3 className="font-display text-xl font-semibold tracking-tight text-foreground">Compare With</h3>
            <div className="mt-3 space-y-2">
              {compareCandidates.map((candidate) => (
                <Link
                  key={candidate.id}
                  href={`/archive/compare?models=${encodeURIComponent(model.id)},${encodeURIComponent(candidate.id)}`}
                  className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground transition-colors hover:border-primary/35 hover:bg-primary/5"
                >
                  <span>{candidate.name}</span>
                  <ExternalLink className="h-4 w-4 text-muted-foreground" />
                </Link>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
