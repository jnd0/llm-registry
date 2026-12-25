import { BenchmarkLeaders } from "@/components/benchmark/benchmark-leaders";
import { domainDefinitions, getBenchmarksForDomain, domainToSlug } from "@/lib/domains";
import { models } from "@/lib/registry-data";
import { categoryStandings } from "@/lib/stats";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { siteName, siteUrl } from "@/lib/site";
import { BenchmarkExpandableList } from "@/components/dashboard/benchmark-expandable-list";
import { toSafeJsonLd } from "@/lib/security";

interface DomainPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return domainDefinitions.map((domain) => ({
    slug: domainToSlug(domain.id),
  }));
}

export async function generateMetadata({ params }: DomainPageProps): Promise<Metadata> {
  const { slug } = await params;
  
  const domain = domainDefinitions.find((d) => domainToSlug(d.id) === slug);
  
  if (!domain) {
    return {
      title: "Domain Not Found",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  return {
    title: `${domain.label} Benchmarks`,
    description: domain.description,
    alternates: {
      canonical: `/domain/${slug}`,
    },
    openGraph: {
      title: `${domain.label} Benchmarks`,
      description: domain.description,
      url: `${siteUrl}/domain/${slug}`,
      type: "article",
      images: [
        {
          url: `${siteUrl}/opengraph-image.png`,
          width: 1200,
          height: 630,
          alt: `${domain.label} - LLM Registry`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${domain.label} Benchmarks`,
      description: domain.description,
      images: [`${siteUrl}/opengraph-image.png`],
    },
  };
}

export default async function DomainPage({ params }: DomainPageProps) {
  const { slug } = await params;
  
  const domainDef = domainDefinitions.find((d) => domainToSlug(d.id) === slug);
  
  if (!domainDef) {
    notFound();
  }

  const benchmarks = getBenchmarksForDomain(domainDef.id);
  const { leaders, qualified, insufficient } = categoryStandings(models, benchmarks);

  const domainPageUrl = `${siteUrl}/domain/${slug}`;
  const domainBreadcrumbJsonLd = {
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
        name: "Domains",
        item: `${siteUrl}/benchmarks`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: domainDef.label,
        item: domainPageUrl,
      },
    ],
  };

  const domainCollectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${domainDef.label} benchmarks and rankings`,
    description: domainDef.longDescription || domainDef.description,
    url: domainPageUrl,
    isPartOf: {
      "@type": "WebSite",
      name: siteName,
      url: siteUrl,
    },
  };

  return (
    <div className="space-y-4">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toSafeJsonLd(domainBreadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toSafeJsonLd(domainCollectionJsonLd) }} />
      <nav className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/leaderboard" className="hover:text-foreground transition-colors">
          Leaderboard
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground font-medium">{domainDef.label}</span>
      </nav>

      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
          {domainDef.label}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
          {domainDef.longDescription || domainDef.description}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <BenchmarkLeaders leaders={leaders} />
        </div>

        <div className="space-y-4">
          <section className="surface-card rounded-xl border border-border/40 p-4">
            <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mb-3">
              Domain Info
            </h2>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Benchmarks</dt>
                <dd className="font-mono text-foreground">{benchmarks.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Configurations with measured tests</dt>
                <dd className="font-mono text-foreground">{qualified.length + insufficient.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Categories</dt>
                <dd className="text-foreground">{domainDef.categories.join(", ")}</dd>
              </div>
            </dl>
          </section>

          <section className="surface-card rounded-xl border border-border/40 p-4">
            <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mb-3">
              Benchmarks
            </h2>
            <BenchmarkExpandableList benchmarks={benchmarks} />
          </section>
        </div>
      </div>
    </div>
  );
}
