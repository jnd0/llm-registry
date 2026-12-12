import Link from "next/link";
export const metadata = { title: "Sponsor the cost calculator", alternates: { canonical: "/partners" } };
export default function Partners() {
  return (
    <article className="max-w-2xl mx-auto my-10 space-y-7">
      <Link href="/" className="text-sm text-primary">
        ← Model pricing
      </Link>
      <h1 className="text-5xl tracking-tight font-semibold">Reach developers choosing an AI provider.</h1>
      <p className="text-lg text-muted-foreground">
        Sponsor the pricing calculator for 30 days. We welcome infrastructure, inference and developer tooling
        companies.
      </p>
      <section className="surface-card p-7 rounded-xl space-y-4">
        <h2 className="text-xl font-semibold">One clearly labelled placement</h2>
        <p>
          Send your product, dates and landing page. We’ll confirm availability, agree on a price and use a
          tagged link so your team can measure referrals.
        </p>
        <p>
          Partners have no influence on prices, model selection or benchmark rankings. Traffic and conversions
          vary.
        </p>
        <a
          className="inline-block bg-primary text-primary-foreground rounded-lg px-4 py-2 font-medium"
          href="mailto:admin@llm-registry.com?subject=Calculator%20sponsorship&body=Product%3A%0ADates%3A%0ALanding%20page%3A"
        >
          Enquire about sponsorship ↗
        </a>
      </section>
    </article>
  );
}
