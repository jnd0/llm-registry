"use client";

import Link from "next/link";
import { usePricing } from "./pricing-session";
import {
  comparisonParams,
  formatRate,
  isOffPeak,
  modelPath,
  money,
  providerLabel,
  sameModel,
} from "@/lib/pricing";
import { OffPeakNote } from "./rate-source";

export function ProviderOptions({ modelKey }: { modelKey: string }) {
  const { rows, ready, input, output } = usePricing();
  const model = rows.find((r) => r.key === modelKey);
  if (!model?.canonical) return null;
  const matches = rows.filter((r) => sameModel(r, model)).sort((a, b) => a.cost.total - b.cost.total);
  if (matches.length < 2) return null;
  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold tracking-tight">Prices for the same model</h2>
      <p className="text-sm text-muted-foreground mt-1 mb-4">
        Estimates use your monthly usage. Check each API’s limits and service tier.
      </p>
      <div className="surface-card rounded-2xl px-4 sm:px-6 divide-y">
        {matches.map((r) => (
          <div
            key={r.key}
            className="grid grid-cols-[1fr_auto] md:grid-cols-[1.5fr_1.2fr_1fr_7rem] gap-x-3 gap-y-2 items-center py-4 text-sm"
          >
            <div className="min-w-0">
              <Link className="font-semibold hover:underline" href={modelPath(r)}>
                {providerLabel(r)}
              </Link>
              <code className="block text-xs text-muted-foreground break-all">{r.id}</code>
            </div>
            <span className="text-xs text-muted-foreground row-start-2 md:row-auto">
              {formatRate(r.input)} in · {formatRate(r.output)} out / 1M
            </span>
            <strong className="text-right font-medium font-mono">
              {ready ? money(r.cost.total) : "—"}
              <span className="text-muted-foreground text-xs"> / mo</span>
            </strong>
            <div className="text-right text-xs font-medium">
              {r.key === modelKey ? (
                <span className="text-muted-foreground">This API</span>
              ) : (
                ready && (
                  <Link
                    className="text-primary hover:underline"
                    prefetch={false}
                    href={"/compare?" + comparisonParams(input, output, [modelKey, r.key])}
                    aria-label={"Compare with " + providerLabel(r) + " " + r.id}
                  >
                    Compare →
                  </Link>
                )
              )}
            </div>
          </div>
        ))}
      </div>
      {matches.some(isOffPeak) && (
        <div className="mt-2">
          <OffPeakNote />
        </div>
      )}
    </section>
  );
}

export function CheaperModels({ modelKey }: { modelKey: string }) {
  const { rows, ready } = usePricing();
  const current = rows.find(row => row.key === modelKey);
  if (!current || !ready) return null;
  const alternatives = rows.filter(r =>
    r.cost.total < current.cost.total && !sameModel(r, current) &&
    r.context >= current.context && !isOffPeak(r) &&
    (!current.tools || r.tools) && (!current.vision || r.vision) &&
    (!current.reasoning || r.reasoning) && (!current.open || r.open)
  ).sort((a,b) => a.cost.total - b.cost.total);
  const shortlist = alternatives.filter((r, i) => alternatives.findIndex(other => sameModel(r, other) || other.key === r.key) === i).slice(0, 3);
  if (!shortlist.length) return null;
  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold tracking-tight">Lower-cost alternatives</h2>
      <p className="mt-1 mb-4 text-sm text-muted-foreground">For your monthly usage, with at least the same context window and listed features. Quality and output limits may differ.</p>
      <div className="surface-card divide-y rounded-2xl px-5">
        {shortlist.map(r => <Link key={r.key} href={modelPath(r)} className="flex items-center justify-between gap-4 py-4 text-sm hover:text-primary">
          <span>{r.name} · {providerLabel(r)}</span>
          <span className="shrink-0 font-mono">{money(r.cost.total)}/mo →</span>
        </Link>)}
      </div>
    </section>
  );
}
