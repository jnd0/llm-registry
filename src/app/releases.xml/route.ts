import prices from "@/data/prices.json";
import { formatRate, modelKey, modelPath, newestReleases, providerLabel } from "@/lib/pricing";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-static";

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function GET() {
  const items = newestReleases(prices.rates, prices.checked)
    .slice(0, 50)
    .map((r) => {
      const description =
        providerLabel(r) +
        " · " +
        formatRate(r.input) +
        " input and " +
        formatRate(r.output) +
        " output per million text tokens. Rates checked " +
        prices.checked +
        ".";
      return `<item>
      <title>${escapeXml(r.name)}</title>
      <link>${escapeXml(siteUrl + modelPath(r))}</link>
      <guid isPermaLink="false">${escapeXml(siteUrl + "/" + modelKey(r))}</guid>
      <pubDate>${new Date(r.released!).toUTCString()}</pubDate>
      <description>${escapeXml(description)}</description>
    </item>`;
    });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
    <title>LLM Registry · Model releases</title>
    <link>${escapeXml(siteUrl)}/</link>
    <atom:link href="${escapeXml(siteUrl)}/releases.xml" rel="self" type="application/rss+xml"/>
    <description>Recent model releases with API prices from models.dev.</description>
    ${items.join("\n")}
    </channel></rss>`,
    { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } },
  );
}
