import { z } from "zod";

export function sponsorshipEnquiry(address?: string) {
  // Public collaboration address listed at https://jnd0.dev/contact.
  const email = z.email().parse(address?.trim() || "hey@jnd0.dev");
  const subject = "LLM Registry calculator sponsorship";
  const body = [
    "I’d like to ask about availability and pricing for a 30-day LLM Registry sponsorship.",
    "Product name",
    "Landing page",
    "Preferred dates",
    "Who is this for?",
  ].join("\r\n\r\n");
  const href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return { email, href };
}

function placement(name: string | undefined, href: string | undefined, campaign: string, content: string) {
  if (!name?.trim() || !href) return null;
  const url = new URL(href);
  if (url.protocol !== "https:" || url.username || url.password)
    throw Error("Expected a public HTTPS sponsor URL");
  url.searchParams.set("utm_source", "llm-registry");
  url.searchParams.set("utm_medium", "sponsored");
  url.searchParams.set("utm_campaign", campaign);
  url.searchParams.set("utm_content", content);
  return { name: name.trim(), url: url.href };
}

export function sponsorPlacement(name?: string, href?: string, provider?: string) {
  return placement(name, href, "calculator", provider ? "pricing-" + provider : "homepage");
}

const guideSponsors = z.record(z.string(), z.strictObject({ name: z.string().min(1), url: z.url() }));

/** One sponsor per guide, from JSON such as {"legal":{"name":"Brand","url":"https://example.org"}}. Off when unset. */
export function guideSponsor(slug: string, slugs: string[], config?: string) {
  if (!config?.trim()) return null;
  const sponsors = guideSponsors.parse(JSON.parse(config));
  const unknown = Object.keys(sponsors).find((key) => !slugs.includes(key));
  if (unknown) throw Error("Unknown guide in USE_CASE_SPONSORS: " + unknown);
  const sponsor = sponsors[slug];
  return sponsor ? placement(sponsor.name, sponsor.url, "best-for", slug) : null;
}
