"use client";
import { useState } from "react";
import Link from "next/link";
import { usePricing } from "@/components/pricing-session";
import { RateSource } from "@/components/rate-source";
import { money, modelPath, providerLabel, validVolume } from "@/lib/pricing";

type Candidate = {
  key: string;
  average: number;
  tests: { id: string; name: string; result: string; aa: boolean }[];
};

export function CodingBudget({ candidates }: { candidates: Candidate[] }) {
  const { rows, input, output, ready, apply } = usePricing();
  const [cap, setCap] = useState("100");
  const valid = ready && +input + +output > 0 && validVolume(cap);
  const priced = candidates.flatMap((candidate) => {
    const rate = rows.find((row) => row.key === candidate.key);
    return rate ? [{ ...candidate, rate }] : [];
  });
  const eligible = valid ? priced.filter(({ rate }) => rate.cost.total <= Number(cap)) : [];
  const best = eligible[0];
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[19rem_1fr]">
      <section className="surface-card space-y-5 rounded-2xl p-5 lg:sticky lg:top-24">
        <h2 className="text-xl font-semibold">Monthly workload</h2>
        {[
          { label: "Budget in USD", value: cap, change: setCap },
          { label: "Input tokens (millions)", value: input, change: (v: string) => apply(v, output) },
          { label: "Output tokens (millions)", value: output, change: (v: string) => apply(input, v) },
        ].map(({ label, value, change }) => (
          <label key={label} className="block text-sm">
            {label}
            <input
              className="mt-1 block w-full rounded-lg border bg-background p-3 font-mono text-lg"
              type="number"
              step="any"
              min="0"
              value={value}
              onChange={(e) => change(e.target.value)}
            />
          </label>
        ))}
        <RateSource />
      </section>
      <section className="min-w-0">
        <div aria-live="polite" className="rounded-2xl bg-primary p-6 text-primary-foreground">
          {!valid ? (
            "Enter a valid budget and a nonzero workload."
          ) : best ? (
            <>
              <p className="text-sm">
                {eligible.length} of {priced.length} priced models fit {money(+cap)}/mo
              </p>
              <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
                <Link
                  href={modelPath(best.rate)}
                  className="text-3xl font-semibold tracking-tight hover:underline"
                >
                  {best.rate.name} ↗
                </Link>
                <strong className="font-mono text-xl">{money(best.rate.cost.total)}/mo</strong>
              </div>
              <p className="mt-2 text-sm">
                {best.average}/100 across {best.tests.length} tests · {money(+cap - best.rate.cost.total)}{" "}
                remaining
              </p>
            </>
          ) : (
            "No qualifying coding model fits this budget. Increase the budget or lower token usage."
          )}
        </div>
        <div className="mt-5 divide-y">
          {priced.map(({ key, average, tests, rate }) => (
            <details key={key} className="py-4">
              <summary className="cursor-pointer text-sm">
                <span className="float-right text-right font-mono">
                  {valid ? money(rate.cost.total) : "—"}
                  {valid && rate.cost.total > +cap && (
                    <span className="block font-sans text-xs text-muted-foreground">Over budget</span>
                  )}
                </span>
                <span className="font-semibold">{rate.name}</span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {providerLabel(rate)} · {tests.length} tests · {average}/100
                </span>
                <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted">
                  <span
                    className={
                      "block h-full " +
                      (valid && rate.cost.total <= +cap ? "bg-primary" : "bg-muted-foreground/50")
                    }
                    style={{ width: average + "%" }}
                  />
                </span>
              </summary>
              <div className="mt-3 rounded-xl bg-muted p-4 text-sm">
                {tests.map((t) => (
                  <Link
                    className="flex justify-between gap-2 py-1 hover:underline"
                    key={t.id}
                    href={"/benchmark/" + t.id}
                  >
                    {t.name}
                    <span>
                      {t.result}
                      {t.aa ? "*" : ""}
                    </span>
                  </Link>
                ))}
                <Link className="mt-2 block text-primary" href={modelPath(rate)}>
                  View rates and sources →
                </Link>
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
