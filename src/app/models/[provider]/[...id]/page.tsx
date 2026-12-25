import { benchmarks, flattenedModels, sources, findParentModel } from "@/lib/registry-data";
import { archivedKeys, deploymentKeys, linkedRates, researchPath } from "@/lib/model-links";
import { sameModel } from "@/lib/pricing";
import { safeExternalHref } from "@/lib/security";
import history from "@/data/price-history.json";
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
import { picksForModel } from "@/lib/best-for";
import { guidePath } from "@/lib/use-cases";
import { pickLabels } from "@/lib/picks";
import { RateSource, OffPeakNote } from "@/components/rate-source";
import { ProviderOptions, CheaperModels } from "@/components/provider-options";
import { ModelEstimate } from "@/components/model-estimate";

export const dynamicParams = false;
export const generateStaticParams = () =>
  [...prices.rates.map(rateKey), ...archivedKeys].map((key) => {
    const [provider, ...id] = key.split("/");
    return { provider, id };
  });
type Props = { params: Promise<{ provider: string; id: string[] }> };

async function deployment({ params }: Props) {
  const { provider, id } = await params;
  const key = [provider, ...id].join("/");
  const rate = prices.rates.find((r) => rateKey(r) === key);
  const model =
    flattenedModels.find((m) => deploymentKeys.get(m.id) === key) ??
    (rate &&
      flattenedModels.find((m) => {
        const primary = linkedRates.get(m.id);
        return primary && sameModel(primary, rate);
      }));
  if (!rate && !model) notFound();
  return { rate, model, key };
}

export async function generateMetadata(props: Props) {
  const { rate: r, model, key } = await deployment(props);
  const hasScores = model && Object.values(model.scores).some((result) => result.score != null);
  if (!r)
    return pageMetadata(
      model!.name + (hasScores ? " archived benchmarks" : " archived deployment"),
      "Archived deployment of " + model!.name + ". No current API price is available for this host.",
      "/models/" + key,
    );
  return pageMetadata(
    r.name +
      (hasScores ? " benchmarks and API pricing on " : " API pricing on ") +
      providers[r.provider].name,
    (hasScores ? "Explore benchmark scores and sources. " : "") +
      `Estimate ${r.name} ${isOffPeak(r) ? "off-peak " : ""}costs at ${formatRate(r.input)} per million input tokens and ${formatRate(r.output)} per million output tokens. Check limits and compare models.`,
    modelPath(r),
  );
}
export default async function ModelPricing(props: Props) {
  const { rate, model, key } = await deployment(props);
  if (!rate)
    return (
      <article className="space-y-5">
        <Link href="/#rates" className="text-primary">
          ← Current API prices
        </Link>
        <h1 className="text-3xl font-semibold">{model!.name}</h1>
        <p>Archived deployment · {key}. This listing no longer has a current API price.</p>
        <ModelBenchmarks model={model!} />
      </article>
    );
  const bestFor = picksForModel(rateKey(rate));
  const previous = history[rateKey(rate) as keyof typeof history] ?? [];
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
          <h1 className="min-w-0 [overflow-wrap:anywhere] font-semibold text-3xl sm:text-5xl tracking-[-.055em]">
            {rate.name} pricing
          </h1>
          {rate.beta && <span className="rounded-md bg-muted text-xs px-2 py-1">Beta</span>}
        </div>
        <RateSource flash={rate.provider === "google" && rate.id.includes("flash") && rate.input === 1.5} />
        {isOffPeak(rate) && (
          <div className="mt-2">
            <OffPeakNote />
          </div>
        )}
        {bestFor.length > 0 && (
          <nav aria-label="Use cases where this model is a pick" className="mt-4 flex flex-wrap gap-2 text-sm">
            {bestFor.map(({ guide, kinds }) => (
              <Link
                key={guide.slug}
                href={guidePath(guide.slug)}
                className="rounded-lg border bg-card px-3 py-1.5 hover:border-primary"
              >
                <span className="font-medium">{guide.name}</span>{" "}
                <span className="text-muted-foreground">
                  {kinds.map((kind) => pickLabels[kind].name.toLowerCase()).join(", ")}
                </span>
              </Link>
            ))}
          </nav>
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
      {previous.length > 0 && (
        <section className="mt-8 space-y-2">
          <h2 className="text-xl font-semibold tracking-tight">Price history</h2>
          <p className="text-sm text-muted-foreground">
            Earlier models.dev observations, in USD per million tokens. Observation dates can differ from
            billing dates.
          </p>
          {previous
            .slice()
            .reverse()
            .map((point) => (
              <p className="text-sm" key={point.checked}>
                {displayDate(point.checked)} · {formatRate(point.input)} input · {formatRate(point.output)}{" "}
                output
              </p>
            ))}
        </section>
      )}
      {model && <ModelBenchmarks model={model} />}
      <CheaperModels modelKey={rateKey(rate)} />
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

function ModelBenchmarks({ model }: { model: (typeof flattenedModels)[number] }) {
  const parent = findParentModel(model.id);
  const family = parent
    ? [parent, ...(parent.variants ?? []).filter((v) => v.id !== model.id)]
    : (model.variants ?? []);
  const results = benchmarks.flatMap((b) => {
    const result = model.scores[b.id];
    if (result?.score == null) return [];
    const source = sources.find((s) => s.id === result.sourceId);
    const href = safeExternalHref(result.sourceUrl) ?? safeExternalHref(source?.url);
    return [{ b, result, source, href }];
  });
  return (
    <>
      {family.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold">Related variants</h2>
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-primary">
            {family.map((m) => (
              <Link key={m.id} href={researchPath(m.id)}>
                {m.name} →
              </Link>
            ))}
          </div>
        </section>
      )}
      {results.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold tracking-tight">Recorded benchmarks</h2>
          <Link className="text-sm text-primary" href={"/archive/compare?models=" + model.id}>
            Compare {model.name} scores →
          </Link>
          <p className="mt-1 mb-4 text-sm text-muted-foreground">
            Open a ranking for test settings, dates and sources.
          </p>
          <div className="surface-card divide-y rounded-2xl px-5">
            {results.map(({ b, result, source, href }) => (
              <div key={b.id} className="py-3">
                <Link
                  className="flex items-center justify-between gap-4 text-sm hover:text-primary"
                  href={"/benchmark/" + b.id}
                >
                  <span>
                    {b.name}
                    <span className="block text-xs text-muted-foreground">
                      {result.asOfDate} {result.notes}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono">
                    {result.score}
                    {b.unit ?? "%"}
                    {result.sourceId === "artificial-analysis" ? "*" : ""} →
                  </span>
                </Link>
                {href && (
                  <a className="text-xs text-primary hover:underline" href={href}>
                    {source?.name ?? "Source"} ·{" "}
                    {result.verificationLevel?.replace("_", " ") ??
                      (result.verified ? "verified" : "unverified")}{" "}
                    ↗
                  </a>
                )}
              </div>
            ))}
          </div>
          {results.some(({ result }) => result.sourceId === "artificial-analysis") && (
            <a className="text-xs text-primary" href="https://artificialanalysis.ai/">
              * Artificial Analysis · 2026-02-16
            </a>
          )}
        </section>
      )}
    </>
  );
}
