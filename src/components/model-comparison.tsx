"use client";
import Link from "next/link";
import { SlidersHorizontal, X, ArrowUpRight, Check, Minus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogClose,
  DialogDescription,
} from "@/components/ui/dialog";
import { usePricing } from "./pricing-session";
import { ModelPicker, Share } from "./cost-explorer";
import { UsageControls } from "./usage-controls";
import { RateSource, OffPeakNote } from "./rate-source";
import {
  displayDate,
  formatRate,
  formatTokens,
  modelPath,
  isOffPeak,
  providerLabel,
  money,
  providers,
  type CostRow,
} from "@/lib/pricing";
import styles from "./cost-explorer.module.css";

function feature(value: boolean | null) {
  return value === null ? (
    "Unknown"
  ) : value ? (
    <span className="inline-flex items-center gap-1">
      <Check size={15} className="text-emerald-600" />
      Yes
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-muted-foreground">
      <Minus size={14} />
      No
    </span>
  );
}

export function ModelComparison({ logos }: { logos: Record<string, string> }) {
  const { input, output, ready, selected, toggle, apply, notice, rows } = usePricing();
  const models = selected.map((key) => rows.find((r) => r.key === key)).filter((r) => r !== undefined);
  const logo = (id: string) => (
    <span
      aria-hidden
      className={styles.mark}
      data-provider={id}
      style={{ backgroundImage: "url(" + JSON.stringify(logos[id]) + ")" }}
    />
  );
  const fields: [string, (r: CostRow) => React.ReactNode][] = [
    ["Monthly estimate", (r) => (ready ? money(r.cost.total) : "—")],
    ["Input / 1M", (r) => formatRate(r.input)],
    ["Output / 1M", (r) => formatRate(r.output)],
    ["Context window", (r) => formatTokens(r.context)],
    ["Max output", (r) => (r.maxOutput ? formatTokens(r.maxOutput) : "Unknown")],
    ["Tool calling", (r) => feature(r.tools)],
    ["Vision input", (r) => feature(r.vision)],
    ["Reasoning", (r) => feature(r.reasoning)],
    ["Open weights", (r) => feature(r.open)],
    ["Released", (r) => (r.released ? displayDate(r.released) : "Unknown")],
    ["API model ID", (r) => <code className="text-xs break-all select-all">{r.id}</code>],
    [
      "Verify rates",
      (r) => (
        <a className="inline-flex gap-1 items-center text-primary" href={providers[r.provider].url}>
          {providers[r.provider].name} <ArrowUpRight size={14} />
        </a>
      ),
    ],
  ];
  return (
    <div className={styles.explorer}>
      <header className="mb-7">
        <h1 className="text-4xl sm:text-5xl tracking-[-.055em] font-semibold mb-3">
          Compare models<span className="text-primary">.</span>
        </h1>
        <RateSource flash={models.some(r => r.provider === "google" && r.id.includes("flash") && r.input === 1.5)} />
      </header>
      <div className="flex flex-wrap gap-3 items-center mb-4">
        <ModelPicker rows={rows} selected={selected} toggle={toggle} logo={logo} ready={ready} />
        <Dialog>
          <DialogTrigger className="inline-flex items-center gap-2 text-[13px] border bg-card font-medium rounded-lg px-3 py-2">
            <SlidersHorizontal size={15} />
            {ready ? input + "M input · " + output + "M output" : "Edit usage"}
          </DialogTrigger>
          <DialogContent className="max-w-md bg-card max-h-[94dvh] overflow-y-auto">
            <DialogTitle className="sr-only">Adjust usage</DialogTitle>
            <DialogDescription className="sr-only">
              Change the token counts used in every estimate.
            </DialogDescription>
            <div className={styles.explorer}>
              <UsageControls input={input} output={output} apply={apply} />
            </div>
            <DialogClose className="rounded-lg bg-primary text-primary-foreground p-2 font-medium">
              Done
            </DialogClose>
          </DialogContent>
        </Dialog>
        <Share input={input} output={output} selected={selected} />
      </div>
      {notice && (
        <p role="status" className="mb-4">
          {notice}
        </p>
      )}
      {models.some(isOffPeak) && (
        <div className="mb-3">
          <OffPeakNote />
        </div>
      )}
      {models.length ? (
        <div className={styles.matrix} tabIndex={0} role="region" aria-label="Side-by-side model comparison">
          <table>
            <thead>
              <tr>
                <th scope="col">Model</th>
                {models.map((r) => (
                  <th key={r.key} scope="col">
                    <div className="flex justify-between items-center mb-2">
                      {logo(r.provider)}
                      <button
                        className="p-1 text-muted-foreground hover:text-primary"
                        onClick={() => toggle(r.key)}
                        aria-label={"Remove " + r.name}
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <Link href={modelPath(r)} className="font-semibold text-[15px] hover:underline">
                      {r.name}
                    </Link>
                    <span className="block text-xs font-normal text-muted-foreground mt-1">
                      {providerLabel(r)}
                      {r.beta && " · Beta"}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fields.map(([label, render]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {models.map((r) => (
                    <td key={r.key}>{render(r)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="surface-card rounded-xl text-center py-14">
          Choose models with Add model to compare costs and features.
        </p>
      )}
      <p className="my-5 text-sm text-muted-foreground">
        USD at listed text rates. Excludes caching, media, tools, tier adjustments and taxes.{" "}
        <Link href="/" className="font-medium text-primary">
          View cost breakdown →
        </Link>
      </p>
    </div>
  );
}
