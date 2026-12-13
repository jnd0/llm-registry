import Link from "next/link";
import { CompareView } from "@/components/dashboard/compare-view";
import { benchmarks, flattenedModels } from "@/lib/registry-data";
import type { Metadata } from "next";
import { Suspense } from "react";
import { siteName, siteUrl } from "@/lib/site";
import { toSafeJsonLd } from "@/lib/security";

export const metadata: Metadata = {
  title: "Compare LLM Models Side by Side — Benchmarks, Pricing & Performance",
  description:
    "Compare AI models head to head across benchmark scores, pricing, context windows, and capabilities. Side-by-side analysis for GPT, Claude, Gemini, DeepSeek, Llama and more.",
  keywords: [
    "llm comparison",
    "compare ai models",
    "ai model side by side",
    "gpt vs claude",
    "llm model comparison",
    "benchmark overlap",
    "llm performance deltas",
    "ai model benchmark comparison",
    "compare llm",
  ],
  alternates: {
    canonical: "/archive/compare",
  },
  openGraph: {
    title: `Compare AI Models Side by Side | ${siteName}`,
    description:
      "Compare AI models head to head across benchmark scores, pricing, context windows, and capabilities.",
    url: `${siteUrl}/archive/compare`,
    type: "website",
    images: [
      {
        url: `${siteUrl}/opengraph-image.png`,
        width: 1200,
        height: 630,
        alt: "LLM model comparison dashboard",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Compare AI Models Side by Side | ${siteName}`,
    description:
      "Compare AI models head to head across benchmark scores, pricing, context windows, and capabilities.",
    images: [`${siteUrl}/opengraph-image.png`],
  },
};

function LoadingShell() {
  return (
    <div className="surface-card rounded-xl px-6 py-10 text-sm font-mono uppercase tracking-widest text-muted-foreground">
      Loading comparison…
    </div>
  );
}

export default function ComparePage() {
  const modelOptions = flattenedModels.filter(m=>m.tier!=="discovered").map((model) => ({
    id: model.id,
    name: model.name,
    provider: model.provider,
    releaseDate: model.releaseDate,
  }));

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `Compare AI Models | ${siteName}`,
    description:
      "Compare AI models head to head across benchmark scores, pricing, context windows, and capabilities.",
    url: `${siteUrl}/archive/compare`,
    isPartOf: {
      "@type": "WebSite",
      name: siteName,
      url: siteUrl,
    },
    about: {
      "@type": "Thing",
      name: "AI Model Comparison",
    },
    keywords: ["LLM comparison", "AI model comparison", "benchmark comparison", "GPT vs Claude"],
  };

  return (
    <div className="animate-in fade-in duration-700 space-y-8 pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toSafeJsonLd(structuredData) }} />

      <header>
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.055em]">Compare models<span className="text-primary">.</span></h1>
        <p className="mt-2 text-muted-foreground">Choose up to three models to compare their benchmark results and specs. For current rates, use the <Link className="text-primary hover:underline" href="/">cost calculator</Link>.</p>
      </header>
      <div className="py-2 sm:py-4">
        <Suspense fallback={<LoadingShell />}>
          <CompareView
            benchmarks={benchmarks}
            modelOptions={modelOptions}
            initialSelectedModels={[]}
          />
        </Suspense>
      </div>
    </div>
  );
}
