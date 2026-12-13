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

export function sponsorPlacement(name?: string, href?: string, provider?: string) {
  if (!name?.trim() || !href) return null;
  const url = new URL(href);
  if (url.protocol !== "https:" || url.username || url.password)
    throw Error("Expected a public HTTPS sponsor URL");
  url.searchParams.set("utm_source", "llm-registry");
  url.searchParams.set("utm_medium", "sponsored");
  url.searchParams.set("utm_campaign", "calculator");
  url.searchParams.set("utm_content", provider ? "pricing-" + provider : "homepage");
  return { name: name.trim(), url: url.href };
}
