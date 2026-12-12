const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://llm-registry.com";

export const siteUrl = rawSiteUrl.replace(/\/$/, "");

export const siteName = "LLM Registry";

export function pageMetadata(title: string, description: string, path: string) {
  const images = [siteUrl + "/opengraph-image.png"];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName, type: "website" as const, images },
    twitter: { title, description, card: "summary_large_image" as const, images },
  };
}
