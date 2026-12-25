import { benchmarks, flattenedModels } from "@/lib/registry-data";
import { domainDefinitions, getDomainForBenchmark } from "@/lib/domains";
import type { Metadata } from "next";
import { BenchmarkDirectory } from "@/components/benchmark-directory";

import { siteName, siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Benchmarks",
  description: "Explore all benchmarks tracked in the LLM Registry.",
  keywords: ["llm benchmarks", "ai evaluation benchmarks", "benchmark categories", "model testing datasets"],
  alternates: {
    canonical: "/benchmarks",
  },
  openGraph: {
    title: `LLM Benchmarks Directory | ${siteName}`,
    description: "Explore all benchmarks tracked in the LLM Registry.",
    url: `${siteUrl}/benchmarks`,
    type: "website",
    images: [
      {
        url: `${siteUrl}/opengraph-image.png`,
        width: 1200,
        height: 630,
        alt: "LLM benchmarks directory",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `LLM Benchmarks Directory | ${siteName}`,
    description: "Explore all benchmarks tracked in the LLM Registry.",
    images: [`${siteUrl}/opengraph-image.png`],
  },
};

export default function BenchmarksPage() {
  const items = benchmarks
    .map((b) => ({
      id: b.id,
      name: b.name,
      category: b.category,
      description: b.description,
      domain: getDomainForBenchmark(b) ?? "Other",
      count: flattenedModels.filter((m) => m.scores[b.id]?.score != null).length,
    }))
    .sort((a, b) => b.count - a.count);
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.055em]">Benchmarks<span className="text-primary">.</span></h1>
        <p className="mt-2 text-muted-foreground">
          Search {items.length} evaluations across {domainDefinitions.length} domains, ordered by model
          coverage.
        </p>
      </header>
      <BenchmarkDirectory items={items} />
    </div>
  );
}
