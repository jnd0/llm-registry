"use client";

import Link from "next/link";
import { usePricing } from "./pricing-session";
import { UsageControls } from "./usage-controls";
import { money, maxModels } from "@/lib/pricing";
import styles from "./cost-explorer.module.css";

export function ModelEstimate({ modelKey }: { modelKey: string }) {
  const { input, output, apply, ready, rows, selected, select } = usePricing();
  const model = rows.find((row) => row.key === modelKey);
  if (!model) return null;
  const included = selected.includes(modelKey);
  const full = !included && selected.length === maxModels;
  return (
    <div className={styles.explorer}>
      <UsageControls input={input} output={output} apply={apply} />
      <section className="surface-card rounded-2xl mt-4 p-6">
        <div className="flex items-center justify-between gap-2">
          <h2>Monthly estimate</h2>
          <strong className="font-mono text-2xl text-primary">{ready ? money(model.cost.total) : "—"}</strong>
        </div>
        {ready && (
          <p className="mt-2 text-muted-foreground">
            {money(model.cost.input)} input + {money(model.cost.output)} output
          </p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          Listed text rates in USD. Excludes caching, media, tools, tier adjustments and taxes.
        </p>
        <Link
          className="block rounded-lg bg-primary !text-primary-foreground mt-5 text-center font-semibold p-3"
          href="/compare"
          onClick={() => {
            if (!included && !full) select([modelKey, ...selected]);
          }}
        >
          {full ? "Edit comparison (6 of 6)" : included ? "View comparison →" : "Add to comparison →"}
        </Link>
      </section>
    </div>
  );
}
