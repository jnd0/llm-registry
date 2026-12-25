"use client";

import { trackAction } from "@/lib/track-action";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, ChartNoAxesColumn, Check, CircleHelp, Link2, Plus, Search, X } from "lucide-react";
import { Popover } from "radix-ui";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  type CostRow,
  money,
  comparisonParams,
  maxModels,
  modelPath,
  matchesPrice,
  isOffPeak,
  providerLabel,
  providers,
  validVolume,
} from "@/lib/pricing";
import { OffPeakNote } from "./rate-source";
import { UsageControls } from "./usage-controls";
import { usePricing } from "./pricing-session";
import { RateDirectory } from "./rate-directory";
import styles from "./cost-explorer.module.css";

export function ModelPicker({
  rows,
  selected,
  toggle,
  logo,
  ready,
}: {
  rows: CostRow[];
  selected: string[];
  toggle: (key: string) => void;
  logo: (id: string) => React.ReactNode;
  ready: boolean;
}) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const filtered = rows.filter((r) => matchesPrice(search, r.key, providers[r.provider].name + " " + r.name));
  const full = selected.length === Math.min(rows.length, maxModels);
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setSearch("");
        setOpen(value);
      }}
    >
      <DialogTrigger className={styles.add}>
        <Plus size={17} />
        {full ? "Edit models" : "Add model"}
      </DialogTrigger>
      <DialogContent className="bg-card rounded-2xl gap-3 max-h-[92dvh] overflow-y-auto">
        <DialogTitle>Compare models</DialogTitle>
        <DialogDescription>
          {selected.length} / {Math.min(rows.length, maxModels)} selected.{" "}
          {full && rows.length > maxModels
            ? "Remove a model to add another."
            : "Choose models to see their monthly costs."}
        </DialogDescription>
        <label className="flex gap-2 border items-center px-3 rounded-lg text-muted-foreground">
          <Search size={17} />
          <input
            type="search"
            className="py-2 w-full text-sm text-foreground"
            aria-label="Find models"
            placeholder="Search by model or provider"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="h-[40dvh] overflow-auto">
          {filtered
            .sort((a, b) => Number(selected.includes(b.key)) - Number(selected.includes(a.key)))
            .map((row) => {
              const picked = selected.includes(row.key);
              return (
                <button
                  key={row.key}
                  className="flex items-center w-full text-left gap-3 px-2 py-2 rounded-lg hover:bg-muted text-sm disabled:opacity-50"
                  aria-pressed={picked}
                  disabled={!picked && full}
                  onClick={() => toggle(row.key)}
                >
                  {logo(row.provider)}
                  <span className="flex-1">
                    {row.name}
                    <small className="block text-muted-foreground">{providerLabel(row)}</small>
                  </span>
                  {ready && <span className="font-mono text-xs">{money(row.cost.total)}</span>}
                  {picked ? <Check size={16} className="text-primary" /> : <Plus size={16} />}
                </button>
              );
            })}
          {!filtered.length && (
            <p className="p-4 text-sm text-muted-foreground">No models match this search.</p>
          )}
        </div>
        <button
          onClick={() => setOpen(false)}
          className="bg-primary text-primary-foreground font-semibold text-sm rounded-lg py-3"
        >
          Done
        </button>
      </DialogContent>
    </Dialog>
  );
}

export function Share({ input, output, selected }: { input: string; output: string; selected: string[] }) {
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus(""), 2200);
    return () => clearTimeout(timer);
  }, [status]);
  async function copy() {
    const url = new URL(location.pathname, location.origin);
    url.search = comparisonParams(input, output, selected).toString();
    try {
      await navigator.clipboard.writeText(url.href);
      trackAction("share");
      setStatus("copied");
    } catch {
      setStatus(url.href);
    }
  }
  return (
    <>
      <button
        className={styles.share}
        onClick={copy}
        disabled={!validVolume(input) || !validVolume(output) || !selected.length}
        aria-live="polite"
      >
        {status === "copied" ? (
          <>
            <Check size={16} />
            Link copied
          </>
        ) : (
          <>
            <Link2 size={17} />
            Share comparison
          </>
        )}
      </button>
      <Dialog open={!!status && status !== "copied"} onOpenChange={() => setStatus("")}>
        <DialogContent>
          <DialogTitle>Share comparison</DialogTitle>
          <DialogDescription>
            Copy this link to share the models and monthly token volumes at the latest registry rates.
          </DialogDescription>
          <input
            readOnly
            value={status}
            onFocus={(e) => e.target.select()}
            aria-label="Comparison link"
            className="border rounded p-2 w-full"
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

export function CostExplorer({
  logos,
  sponsor,
  checked,
}: {
  logos: Record<string, string>;
  sponsor: { url: string; name: string } | null;
  checked: string;
}) {
  const { rows, input, output, ready, selected, toggle, reset, apply, notice } = usePricing();
  const singleProvider = rows.every((r) => r.provider === rows[0].provider);
  const chart = rows.filter((r) => selected.includes(r.key)).sort((a, b) => b.cost.total - a.cost.total);
  const max = chart[0]?.cost.total || 1;

  function logo(id: string) {
    return (
      <span
        aria-hidden
        className={styles.mark}
        data-provider={id}
        style={{ backgroundImage: logos[id] ? "url(" + JSON.stringify(logos[id]) + ")" : undefined }}
      >
        {!logos[id] && providers[id].name[0]}
      </span>
    );
  }
  return (
    <div className={styles.explorer}>
      <div className={styles.workbench} id="calculator">
        <UsageControls input={input} output={output} apply={apply} reset={reset} />
        <section className={styles.chart}>
          <div className={styles.between}>
            <h2>
              <ChartNoAxesColumn size={21} strokeWidth={2.5} />
              Estimated monthly cost
              <Popover.Root>
                <Popover.Trigger aria-label="How estimates work">
                  <CircleHelp size={15} />
                </Popover.Trigger>
                <Popover.Portal>
                  <Popover.Content className={styles.popover} sideOffset={8} collisionPadding={16}>
                    We multiply input and output tokens by their separate USD rates, then add the two costs.
                    Presets are examples. Standard text only. Excludes caching, media, tools, long-context
                    tiers, discounts and taxes. Shared links use the latest registry rates.
                  </Popover.Content>
                </Popover.Portal>
              </Popover.Root>
            </h2>
            <div className={styles.legend}>
              <span>Input</span>
              <span>Output</span>
            </div>
          </div>
          <div className={styles.bars} aria-live="polite">
            {!chart.length ? (
              <p>Choose a model to estimate its cost.</p>
            ) : (
              chart.map((row) => (
                <div className={styles.barRow} key={row.key}>
                  <Link className={styles.name} href={modelPath(row)} prefetch={false}>
                    {logo(row.provider)}
                    <span title={row.key}>
                      {row.name}
                      {chart.some((other) => other.name === row.name && other.key !== row.key) && (
                        <small className="block text-muted-foreground font-normal">
                          {providers[row.provider].name}
                        </small>
                      )}
                    </span>
                  </Link>
                  <Popover.Root>
                    <Popover.Trigger
                      title={
                        ready
                          ? "Input " + money(row.cost.input) + " · Output " + money(row.cost.output)
                          : undefined
                      }
                      className={styles.track}
                      disabled={!ready}
                      aria-label={row.name + " cost breakdown"}
                    >
                      <span style={{ width: (row.cost.total / max) * 100 + "%" }}>
                        <i style={{ width: (row.cost.input / (row.cost.total || 1)) * 100 + "%" }} />
                        <i />
                      </span>
                    </Popover.Trigger>
                    <Popover.Portal>
                      <Popover.Content className={styles.popover} sideOffset={8} collisionPadding={12}>
                        <b>
                          {row.name} · {providerLabel(row)}
                        </b>
                        <p>
                          Input {input}M × ${row.input} = {money(row.cost.input)}
                        </p>
                        <p>
                          Output {output}M × ${row.output} = {money(row.cost.output)}
                        </p>
                      </Popover.Content>
                    </Popover.Portal>
                  </Popover.Root>
                  <strong>{ready ? money(row.cost.total) : "—"}</strong>
                  <button onClick={() => toggle(row.key)} aria-label={"Remove " + row.name + " from chart"}>
                    <X size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
          {chart.some(isOffPeak) && <OffPeakNote />}
          {notice && <p role="status">{notice}</p>}
          <div className={styles.chartBottom}>
            <ModelPicker rows={rows} selected={selected} toggle={toggle} logo={logo} ready={ready} />
            <Link className={styles.compareLink} href="/compare">
              Compare specs ({selected.length}) →
            </Link>
            <Share input={input} output={output} selected={selected} />
          </div>
        </section>
      </div>
      {sponsor && (
        <div className={styles.sponsor}>
          <a onClick={() => trackAction("sponsor")} href={sponsor.url} rel="sponsored noopener" target="_blank">
            Sponsored by {sponsor.name}
            <ArrowUpRight size={15} />
          </a>
        </div>
      )}
      {singleProvider && ready && selected.length > 0 && (
        <Link
          prefetch={false}
          className="inline-flex mt-5 items-center gap-2 text-primary font-medium"
          href={"/?" + comparisonParams(input, output, selected)}
        >
          Compare these costs with other providers →
        </Link>
      )}
      <RateDirectory
        rows={rows}
        ready={ready}
        selected={selected}
        toggle={toggle}
        logo={logo}
        checked={checked}
        input={input}
        output={output}
      />
    </div>
  );
}
