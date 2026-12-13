import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Gift } from "lucide-react";
import prices from "@/data/prices.json";
import { logos } from "@/lib/provider-logos";
import {
  providers,
  modelPath,
  isOffPeak,
  rateKey,
  formatRate,
  formatTokens,
  displayDate,
  creditLink,
} from "@/lib/pricing";
import { pageMetadata } from "@/lib/site";
import { RateSource, OffPeakNote } from "@/components/rate-source";
import { ProviderOptions } from "@/components/provider-options";
import { ModelEstimate } from "@/components/model-estimate";

export const dynamicParams = false;
export const generateStaticParams = () =>
  prices.rates.map((r) => ({ provider: r.provider, id: r.id.split("/") }));
type Props = { params: Promise<{ provider: string; id: string[] }> };
async function getRate({ params }: Props) {
  const { provider, id } = await params;
  const rate = prices.rates.find((r) => r.provider === provider && r.id === id.join("/"));
  if (!rate) notFound();
  return rate;
}
export async function generateMetadata(props: Props) {
  const r = await getRate(props);
  return pageMetadata(
    r.name + " API pricing on " + providers[r.provider].name,
    `Estimate ${r.name} ${isOffPeak(r) ? "off-peak " : ""}costs at ${formatRate(r.input)} per million input tokens and ${formatRate(r.output)} per million output tokens. Check limits and compare models.`,
    modelPath(r),
  );
}
export default async function ModelPricing(props: Props) {
  const rate = await getRate(props);
  const company = providers[rate.provider];
  const source = "/pricing/" + rate.provider;
  const credit = creditLink(rate.provider, "model");
  const facts = [
    ["Input per 1M tokens", formatRate(rate.input)],
    ["Output per 1M tokens", formatRate(rate.output)],
    ["Context window", formatTokens(rate.context) + " tokens"],
    ["Max output", rate.maxOutput ? formatTokens(rate.maxOutput) + " tokens" : "Unknown"],
    ["Vision input", rate.vision ? "Yes" : "No"],
    ["Tool calling", rate.tools ? "Yes" : "No"],
    ["Reasoning", rate.reasoning == null ? "Unknown" : rate.reasoning ? "Yes" : "No"],
    ["Open weights", rate.open ? "Yes" : "No"],
    ["Released", rate.released ? displayDate(rate.released) : "Unknown"],
    ["API model ID", rate.id],
  ];
  return (
    <>
      <nav className="flex gap-2 text-sm text-muted-foreground mb-6">
        <Link className="hover:text-primary" href="/#rates">
          All models
        </Link>{" "}
        /{" "}
        <Link href={source} className="hover:text-primary">
          {company.name}
        </Link>
      </nav>
      <header className="mb-8">
        <div className="flex items-center gap-3 mb-3">
          <span
            aria-hidden
            className="shrink-0 size-10 sm:size-12 bg-contain bg-center bg-no-repeat dark:bg-white dark:rounded-lg"
            style={{ backgroundImage: "url(" + JSON.stringify(logos[rate.provider]) + ")" }}
          />
          <h1 className="min-w-0 [overflow-wrap:anywhere] font-semibold text-3xl sm:text-5xl tracking-[-.055em]">{rate.name} pricing</h1>
          {rate.beta && <span className="rounded-md bg-muted text-xs px-2 py-1">Beta</span>}
        </div>
        <RateSource />
        {isOffPeak(rate) && (
          <div className="mt-2">
            <OffPeakNote />
          </div>
        )}
      </header>
      <div className="grid lg:grid-cols-[1.35fr_1fr] items-start gap-6">
        <section className="surface-card rounded-2xl px-5 sm:px-7">
          <h2 className="font-semibold text-xl tracking-tight py-5">API pricing and limits</h2>
          <dl>
            {facts.map(([label, value], i) => (
              <div key={label} className="flex items-center justify-between gap-4 py-3 border-t text-sm">
                <dt className="text-muted-foreground">{label}</dt>
                <dd
                  className={
                    "text-right font-mono break-all select-all " +
                    (i < 2 ? "text-primary font-medium text-base" : "text-[13px]")
                  }
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <a
            href={company.url}
            className="flex items-center gap-1 text-primary text-sm font-medium py-5 border-t"
          >
            Check {company.name} pricing <ArrowUpRight size={15} />
          </a>
        </section>
        <ModelEstimate modelKey={rateKey(rate)} />
      </div>
      <ProviderOptions modelKey={rateKey(rate)} />
      <div className="flex flex-wrap gap-4 justify-between mt-7 text-sm font-medium text-primary">
        <Link href={source}>All {company.name} models →</Link>
        {credit && (
          <a className="flex gap-2 items-center" href={credit}>
            <Gift size={16} />
            {company.name} startup credits <ArrowUpRight size={15} />
          </a>
        )}
      </div>
    </>
  );
}
