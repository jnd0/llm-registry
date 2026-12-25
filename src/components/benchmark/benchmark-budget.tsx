"use client";

import Link from "next/link";
import { useState } from "react";
import { usePricing } from "@/components/pricing-session";
import { modelPath, money, providerLabel, validVolume } from "@/lib/pricing";
import { RateSource } from "@/components/rate-source";

type Candidate = { key: string; score: string; notes?: string };

// Candidates arrive in benchmark order, including lower-is-better metrics.
export function BenchmarkBudget({ candidates, total }: { candidates: Candidate[]; total: number }) {
  const { rows, input, output, ready, apply } = usePricing();
  const [cap, setCap] = useState("100");
  const valid = ready && +input + +output > 0 && validVolume(cap);
  const options = candidates.flatMap((candidate) => {
    const row = rows.find((row) => row.key === candidate.key);
    return row ? [{ ...candidate, row }] : [];
  });
  const pick = options.find(({ row }) => row.cost.total <= Number(cap));
  if (!options.length) return null;
  return (
    <section className="surface-card space-y-3 rounded-xl border border-primary/25 p-4 text-sm">
      <h2 className="text-lg font-semibold tracking-tight">Best score in budget</h2>
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "USD / mo", value: cap, change: setCap },
          { label: "Input (M)", value: input, change: (v: string) => apply(v, output) },
          { label: "Output (M)", value: output, change: (v: string) => apply(input, v) },
        ].map(({ label, value, change }) => (
          <label key={label} className="text-xs text-muted-foreground">
            {label}
            <input
              type="number"
              step="any"
              min="0"
              inputMode="decimal"
              value={value}
              onChange={(e) => change(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background p-2 text-sm text-foreground"
            />
          </label>
        ))}
      </div>
      <div aria-live="polite" className="rounded-lg bg-primary/5 p-3">
        {!valid ? (
          "Enter a budget and monthly token volumes in millions."
        ) : pick ? (
          <>
            <Link href={modelPath(pick.row)} className="font-semibold text-primary hover:underline">
              {pick.row.name} →
            </Link>
            <p className="mt-1 font-mono">
              {pick.score} · {money(pick.row.cost.total)}/mo
            </p>
            <p className="text-xs text-muted-foreground">{providerLabel(pick.row)}</p>
            {pick.notes && <p className="mt-1 text-xs">{pick.notes}</p>}
          </>
        ) : (
          "No matching model fits this budget."
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {options.length} of {total} results have matching standard API prices and eligible scores. Costs use the listed host only. Excludes
        community runs and estimates. Test settings vary. Text tokens only.
      </p>
      <RateSource flash={pick?.row.provider === "google" && pick.row.id.includes("flash")} />
    </section>
  );
}
