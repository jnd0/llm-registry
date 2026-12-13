import type { MetadataRoute } from "next";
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
  return [
    ...paths.map((path) => ({ url: siteUrl + path, lastModified: prices.checked })),
    { url: siteUrl + "/partners" },
  ];
}
