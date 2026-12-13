import test from "node:test";
import assert from "node:assert/strict";
import { sponsorshipEnquiry, sponsorPlacement } from "../src/lib/sponsorship.ts";

test("enquiries open a draft addressed to one configured recipient", () => {
  const { href, email } = sponsorshipEnquiry("  partnerships+llm@example.org ");
  const draft = new URL(href);
  assert.equal(draft.protocol, "mailto:");
  assert.equal(draft.pathname, "partnerships+llm@example.org");
  assert.equal(draft.pathname, email);
  assert.match(draft.searchParams.get("subject"), /LLM Registry/);
  assert.match(draft.searchParams.get("body"), /Landing page.*Preferred dates/s);
  assert.throws(() => sponsorshipEnquiry("invalid"));
  assert.throws(() => sponsorshipEnquiry("hello@example.org?bcc=other@example.org"));
});

test("sponsorship is off without both settings, and accepts only HTTPS without credentials", () => {
  assert.equal(sponsorPlacement(), null);
  assert.equal(sponsorPlacement("Brand"), null);
  assert.equal(sponsorPlacement(" ", "https://example.org"), null);
  assert.throws(() => sponsorPlacement("Brand", "http://example.org"));
  assert.throws(() => sponsorPlacement("Brand", "https://name@example.org"));
});

test("referrals identify the placement without transmitting a visitor’s comparison", () => {
  for (const provider of [undefined, "openai"]) {
    const placement = sponsorPlacement("Brand", "https://example.org/?ref=site#start", provider);
    const url = new URL(placement.url);
    assert.equal(url.hash, "#start");
    assert.deepEqual(Object.fromEntries(url.searchParams), {
      ref: "site",
      utm_source: "llm-registry",
      utm_medium: "sponsored",
      utm_campaign: "calculator",
      utm_content: provider ? "pricing-openai" : "homepage",
    });
  }
});
