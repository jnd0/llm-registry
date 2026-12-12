import { icons } from "@iconify-json/logos";
import { providers, creditLink, matchesBenchmark } from "@/lib/pricing";
import { CostExplorer } from "@/components/cost-explorer";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, Gift } from "lucide-react";
import prices from "@/data/prices.json";
import { RegistryWave } from "./registry-wave";
import { models } from "@/lib/registry-data";

function sponsorPlacement() {
  const name = process.env.CALCULATOR_SPONSOR_NAME?.trim();
  const href = process.env.CALCULATOR_SPONSOR_URL;
  if (!name || !href) return null;
  const url = new URL(href);
  if (url.protocol !== "https:" || url.username || url.password)
    throw Error("Expected a public HTTPS sponsor URL");
  url.searchParams.set("utm_source", "llm-registry");
  url.searchParams.set("utm_medium", "sponsored");
  url.searchParams.set("utm_campaign", "calculator");
  return { name, url: url.href };
}

export function PricingPage({ provider }: { provider?: string }) {
  const logos = Object.fromEntries(
    Object.entries(providers).map(([key, { logo }]) => {
      const icon = icons.icons[logo];
      return [
        key,
        icon
          ? "data:image/svg+xml," +
            encodeURIComponent(
              `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${icon.width ?? icons.width ?? 16} ${icon.height ?? icons.height ?? 16}">${icon.body}</svg>`,
            )
          : "",
      ];
    }),
  );
  const company = provider ? providers[provider] : null;
  const rates = prices.rates
    .filter((r) => !provider || provider === r.provider)
    .map((rate) => {
      const match = models.find((model) => model.tier !== "discovered" && matchesBenchmark(rate, model));
      return { ...rate, benchmarkId: match?.id };
    });
  const checked = new Date(prices.checked).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  const credits = provider
    ? creditLink(provider, "provider")
    : "https://startup-perks.com/?category=ai&utm_source=llm-registry&utm_medium=referral&utm_campaign=pricing";
  return (
    <>
      <header className="relative -mt-7 md:-mt-10 isolate py-6 md:py-11">
        <div className="absolute inset-0 -z-10 hidden md:block max-lg:opacity-40 overflow-hidden">
          <RegistryWave />
        </div>
        {company && (
          <Link className="text-sm text-primary inline-block mb-3" href="/">
            ← All providers
          </Link>
        )}
        <h1 className="text-[clamp(2rem,4.4vw,3.55rem)] font-[650] leading-[1.1] tracking-[-.063em]">
          {company ? company.name + " API pricing" : "LLM cost calculator"}
          <span className="text-primary">.</span>
        </h1>
        <p className="mt-3 text-sm sm:text-[17px] tracking-[-.015em] text-muted-foreground">
          {company ? (
            <>
              Estimate monthly costs for {rates.length} models.{" "}
              <a className="text-primary inline-flex items-center gap-1" href={company.url}>
                Official rates <ArrowUpRight size={15} />
              </a>
            </>
          ) : (
            <>
              Compare API costs for <b className="text-foreground font-semibold">{rates.length} models</b>{" "}
              from <b className="text-foreground font-semibold">{Object.keys(providers).length} providers</b>.
            </>
          )}
        </p>
      </header>
      <CostExplorer
        key={provider ?? "all"}
        rates={rates}
        logos={logos}
        checked={checked}
        sponsor={sponsorPlacement()}
      />
      <section className="my-10">
        <h2 className="mb-4 text-xl font-semibold tracking-tight">API pricing by provider</h2>
        <div className="flex gap-2 flex-wrap">
          {Object.entries(providers).map(([id, p]) => (
            <Link
              key={id}
              href={"/pricing/" + id}
              aria-current={id === provider ? "page" : undefined}
              className="flex gap-2 items-center rounded-lg bg-card border px-3 py-2 text-sm hover:border-primary aria-[current=page]:border-primary"
            >
              <span
                aria-hidden
                className="size-5 bg-no-repeat bg-center bg-contain dark:rounded dark:bg-white"
                style={{ backgroundImage: "url(" + JSON.stringify(logos[id]) + ")" }}
              />
              {p.name}
            </Link>
          ))}
        </div>
      </section>
      <section className="mb-10">
        <h2 className="mb-4 text-xl font-semibold tracking-tight">
          How to read {company?.name ?? "LLM"} API prices
        </h2>
        {[
          [
            "What does a million tokens cost?",
            `Input and output use separate rates. For example, one million input tokens and one million output tokens on ${rates[0].name} through ${providers[rates[0].provider].name} cost $${rates[0].input} + $${rates[0].output} = $${(rates[0].input + rates[0].output).toFixed(2)} at the listed text rates. Multiply each rate by your own monthly token count in millions, then add the results.`,
          ],
          [
            "How do I estimate usage before launch?",
            "Start with a sample of requests. Count the system message, conversation history and user message as input, and the generated reply as output. Use Estimate from requests to multiply those averages by your expected monthly volume.",
          ],
          [
            "Which costs are excluded?",
            "These estimates use standard text rates. Your provider may bill differently for cached input, long prompts, media, tools, batches or taxes. Check the provider’s pricing page before committing to a budget.",
          ],
          [
            "How do I compare models fairly?",
            "Filter by the features your application needs and check that each request fits the context window. Models can tokenize the same text differently. Test your actual prompts and check benchmark coverage before choosing by price alone.",
          ],
        ].map(([question, answer]) => (
          <details key={question} className="group border-t text-sm">
            <summary className="flex items-center justify-between py-4 gap-4 font-medium cursor-pointer">
              {question}
              <ChevronDown className="group-open:rotate-180" size={16} />
            </summary>
            <p className="max-w-3xl pb-5 leading-6 text-muted-foreground">{answer}</p>
          </details>
        ))}
      </section>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-5 text-sm text-muted-foreground">
        <p>
          Text rates from{" "}
          <a className="underline" href="https://models.dev">
            models.dev
          </a>{" "}
          ·{" "}
          <a className="underline" href="/models-dev-license.txt">
            MIT license
          </a>{" "}
          ·{" "}
          <Link className="underline" href="/leaderboard">
            Benchmark rankings
          </Link>
        </p>
        {credits && (
          <a className="text-primary font-medium inline-flex items-center gap-2" href={credits}>
            <Gift size={16} />
            Explore {company?.name ?? "AI"} startup credits <ArrowUpRight size={15} />
          </a>
        )}
      </div>
    </>
  );
}
