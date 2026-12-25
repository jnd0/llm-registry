import { RateSource } from "./rate-source";
import { sponsorPlacement } from "@/lib/sponsorship";
import { logos } from "@/lib/provider-logos";
import { providers, creditLink, displayDate, isOffPeak, modelKey } from "@/lib/pricing";
import { CostExplorer } from "@/components/cost-explorer";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, Gift } from "lucide-react";
import prices from "@/data/prices.json";
import { RegistryWave } from "./registry-wave";
import { guidePath, useCases } from "@/lib/use-cases";

export function PricingPage({ provider }: { provider?: string }) {
  const company = provider ? providers[provider] : null;
  const rates = prices.rates.filter((r) => !provider || provider === r.provider);
  const checked = displayDate(prices.checked);
  const credits = provider
    ? creditLink(provider, "provider")
    : "https://startup-perks.com/?category=ai&utm_source=llm-registry&utm_medium=referral&utm_campaign=pricing";
  return (
    <>
      <header className="relative -mt-7 md:-mt-10 isolate py-6 md:py-9">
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
              Compare API costs for{" "}
              <b className="text-foreground font-semibold">{new Set(rates.map(modelKey)).size} models</b> from{" "}
              <b className="text-foreground font-semibold">{Object.keys(providers).length} providers</b>.
            </>
          )}
        </p>
        <div className="mt-2.5">
          <RateSource flash={!provider || provider === "google"} />
        </div>
        {!company && (
          <nav aria-label="Best models by use case" className="mt-5 flex flex-wrap items-center gap-2 text-sm">
            <Link href="/best-for" className="mr-1 font-medium hover:text-primary">
              Find the best model for
            </Link>
            {useCases.map((useCase) => (
              <Link
                key={useCase.slug}
                href={guidePath(useCase.slug)}
                prefetch={false}
                className="rounded-lg border bg-card px-2.5 py-1.5 hover:border-primary hover:text-primary"
              >
                {useCase.name}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <CostExplorer
        key={provider ?? "all"}
        logos={logos}
        checked={checked}
        sponsor={sponsorPlacement(
          process.env.CALCULATOR_SPONSOR_NAME,
          process.env.CALCULATOR_SPONSOR_URL,
          provider,
        )}
      />
      <section className="my-10">
        <h2 className="mb-4 text-xl font-semibold tracking-tight">API pricing by provider</h2>
        <div className="flex gap-2 flex-wrap">
          {Object.entries(providers)
            .sort(([, a], [, b]) => a.name.localeCompare(b.name, "en"))
            .map(([id, p]) => (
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
            `Input and output use separate rates. For example, one million input tokens and one million output tokens on ${rates[0].name} through ${providers[rates[0].provider].name} cost $${rates[0].input} + $${rates[0].output} = $${(rates[0].input + rates[0].output).toFixed(2)} at the listed ${isOffPeak(rates[0]) ? "off-peak " : ""}text rates. Multiply each rate by your own monthly token count in millions, then add the results.`,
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
            "How are new models added?",
            "A daily check looks for changes in models.dev. We review new listings before publishing them. The table shows one row per API, so one model can appear under several providers. We link them only when the source gives them the same model ID.",
          ],
          [
            "How do I compare models fairly?",
            "Filter by the features your application needs and check that each request fits the context window. Models can tokenize the same text differently. Test the same sample prompts with each model before choosing by price alone.",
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
          </a>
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
