import type { MetadataRoute } from "next";
import { flattenedModels, benchmarks } from "@/lib/registry-data";
import { benchmarkCategories, categoryToSlug } from "@/lib/categories";
import { domainDefinitions, domainToSlug } from "@/lib/domains";
import prices from "@/data/prices.json";
import { modelPath, providers } from "@/lib/pricing";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/compare",
    ...Object.keys(providers).map((id) => "/pricing/" + id),
    ...prices.rates.map(modelPath),
  ];
  const research = [
    "/leaderboard",
    "/benchmarks",
    "/archive/compare",
    "/explore",
    "/about",
    "/api-docs",
    ...benchmarkCategories.map((category) => "/leaderboard/" + categoryToSlug(category)),
    ...domainDefinitions.map((domain) => "/domain/" + domainToSlug(domain.id)),
    ...benchmarks.map((benchmark) => "/benchmark/" + benchmark.id),
    ...flattenedModels.filter((model) => model.tier !== "discovered").map((model) => "/model/" + model.id),
  ];
  return [
    ...paths.map((path) => ({ url: siteUrl + path, lastModified: prices.checked })),
    ...research.map((path) => ({ url: siteUrl + path })),
  ];
}
