import { researchPath } from "@/lib/model-links";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { benchmarkCategories, categoryToSlug, slugToCategory } from "@/lib/categories";
import { siteName, siteUrl } from "@/lib/site";

import { ClientCategoryLeaderboard } from "@/components/dashboard/client-category-leaderboard";
import { models, benchmarks } from "@/lib/registry-data";
import { toSafeJsonLd } from "@/lib/security";
import { categoryStandings } from "@/lib/stats";

interface CategoryPageProps {
  params: Promise<{ category: string }>;
}

export async function generateStaticParams() {
  return benchmarkCategories.map((category) => ({
    category: categoryToSlug(category),
  }));
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { category: categorySlug } = await params;
  const activeCategory = slugToCategory(categorySlug);

  if (!activeCategory) {
    return {
      title: "Category",
      description: "Category leaderboard in LLM Registry.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const description = `Compare top ${activeCategory.toLowerCase()} AI models by normalized benchmark scores. Rankings for GPT, Claude, Gemini, DeepSeek and more — with provenance and pricing.`;

  return {
    title: `${activeCategory} Leaderboard — Compare AI Models`,
    description,
    keywords: [
      `${activeCategory.toLowerCase()} leaderboard`,
      `${activeCategory.toLowerCase()} llm benchmark`,
      `best ai for ${activeCategory.toLowerCase()}`,
      `compare ${activeCategory.toLowerCase()} models`,
      "llm category rankings",
      "ai model comparison",
    ],
    alternates: {
      canonical: `/leaderboard/${categorySlug}`,
    },
    openGraph: {
      title: `${activeCategory} Leaderboard | ${siteName}`,
      description,
      url: `${siteUrl}/leaderboard/${categorySlug}`,
      type: "website",
      images: [
        {
          url: `${siteUrl}/opengraph-image.png`,
          width: 1200,
          height: 630,
          alt: `${activeCategory} leaderboard`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${activeCategory} Leaderboard | ${siteName}`,
      description,
      images: [`${siteUrl}/opengraph-image.png`],
    },
  };
}

export default async function CategoryLeaderboardPage({ params }: CategoryPageProps) {
  const { category: categorySlug } = await params;
  const activeCategory = slugToCategory(categorySlug);

  if (!activeCategory) return notFound();

  const scoped = benchmarks.filter((b) => b.category === activeCategory);
  const { ranked, insufficient, leaders } = categoryStandings(models, scoped);
  const topModels = ranked.slice(0, 10);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `${activeCategory} LLM Leaderboard`,
    description: `Normalized benchmark rankings for ${activeCategory} AI models with provenance tracking.`,
    url: `${siteUrl}/leaderboard/${categorySlug}`,
    creator: { "@type": "Organization", name: siteName },
    keywords: [activeCategory, "LLM", "benchmark", "leaderboard", "AI evaluation"],
    ...(topModels.length > 0 && {
      distribution: topModels.map((entry, i) => ({
        "@type": "DataDownload",
        name: entry.model.name,
        contentUrl: `${siteUrl}${researchPath(entry.model.id)}`,
        position: i + 1,
      })),
    }),
  };

  const itemListData =
    topModels.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: `Top ${activeCategory} AI Models`,
          itemListElement: topModels.map((entry, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: entry.model.name,
            url: `${siteUrl}${researchPath(entry.model.id)}`,
          })),
        }
      : null;

  return (
    <div className="animate-in fade-in duration-500 space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toSafeJsonLd(structuredData) }} />
      {itemListData && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toSafeJsonLd(itemListData) }} />
      )}

      <section className="surface-panel rounded-2xl px-5 py-6 sm:px-7 sm:py-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="label-eyebrow">Category Leaderboard</p>
            <h1 className="mt-2 text-3xl font-display font-bold tracking-tight text-foreground sm:text-4xl">
              {activeCategory}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Category averages require at least three measured scores. Estimates are excluded. Test coverage
              varies by model.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/leaderboard"
                className="chip-pill px-3 py-1.5 text-[11px] font-mono tracking-wide text-muted-foreground hover:text-foreground"
              >
                Global View
              </Link>
              {benchmarkCategories.map((category) => {
                const slug = categoryToSlug(category);
                const isActive = category === activeCategory;
                return (
                  <Link
                    key={category}
                    href={`/leaderboard/${slug}`}
                    className={`chip-pill px-3 py-1.5 text-[11px] font-mono tracking-wide transition-colors ${isActive ? "border-primary/40 bg-primary/12 text-primary" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    {category}
                  </Link>
                );
              })}
            </div>
          </div>

          <Link
            href={`/archive/compare?category=${categorySlug}`}
            className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground shadow-[0_12px_28px_-20px_var(--color-primary)] transition-colors hover:bg-primary/90"
          >
            Compare in {activeCategory}
          </Link>
        </div>
      </section>

      {activeCategory === "Coding" && (
        <Link className="block font-medium text-primary" href="/best-coding-model-under-100">
          Best coding model under $100/month →
        </Link>
      )}
      {ranked.length ? (
        <ClientCategoryLeaderboard
          models={ranked.map((r) => r.model)}
          benchmarks={benchmarks}
          activeCategory={activeCategory}
          activeCategorySlug={categorySlug}
        />
      ) : (
        <section>
          <h2 className="text-xl font-semibold">Leaders by benchmark</h2>
          <p className="my-3 text-sm text-muted-foreground">
            Fewer than two models have three measured scores in this category.
          </p>
          {leaders.map(({ benchmark, model, score }) => (
            <div
              className="grid gap-1 border-t py-3 sm:grid-cols-[1fr_1fr_auto]"
              key={benchmark.id + model.id}
            >
              <Link className="text-primary" href={"/benchmark/" + benchmark.id}>
                {benchmark.name}
              </Link>
              <Link href={researchPath(model.id)}>{model.name}</Link>
              <strong className="font-mono">
                {score}
                {benchmark.unit ?? "%"}
                {model.scores[benchmark.id].sourceId === "artificial-analysis" ? "*" : ""}
              </strong>
            </div>
          ))}
          {leaders.some(
            ({ model, benchmark }) => model.scores[benchmark.id].sourceId === "artificial-analysis",
          ) && (
            <a className="text-sm text-primary" href="https://artificialanalysis.ai/">
              * Artificial Analysis · 2026-02-16
            </a>
          )}
          {!leaders.length && <p>No measured scores yet.</p>}
        </section>
      )}
      {insufficient.length > 0 && (
        <details className="surface-card rounded-xl p-5">
          <summary className="cursor-pointer font-semibold">Not enough data ({insufficient.length})</summary>
          <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">
            {insufficient.map(({ model, count }) => (
              <li className="flex justify-between gap-2 border-t py-2 text-sm" key={model.id}>
                <Link href={researchPath(model.id)}>{model.name}</Link>
                <span>{count}/3 tests</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
