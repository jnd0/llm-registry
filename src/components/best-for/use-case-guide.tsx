"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { usePricing } from "@/components/pricing-session";
import { CostMap } from "./cost-map";
import { formatRate, formatTokens, modelPath, money, providers, validVolume, type CostRow } from "@/lib/pricing";
import { choosePicks, effortLabel, pickLabels, overlapsTop, winsPer100, withinBudget, type PickKind, type Ranked } from "@/lib/picks";

const kinds = Object.keys(pickLabels) as PickKind[];
const visibleRows = 12;

export type GuideRow = Ranked & { rate: CostRow; monthly: number };
export const rowId = (row: Ranked) => row.key + " " + row.effort;

export function UseCaseGuide({
  ranked,
  agent,
  title,
  basis,
  logos,
}: {
  ranked: Ranked[];
  agent: boolean;
  title: string;
  basis?: string;
  logos: Record<string, string>;
}) {
  const { rows, input, output, ready, apply } = usePricing();
  const [tasks, setTasks] = useState("100");
  const [cap, setCap] = useState("");
  const [expanded, setExpanded] = useState(false);

  const rates = useMemo(() => new Map(rows.map((row) => [row.key, row])), [rows]);
  const validWork = agent ? validVolume(tasks) && +tasks > 0 : ready && +input + +output > 0;
  // Accept thousands separators. Anything else that is not a number is an error, not a missing budget.
  const budget = cap.trim().replace(/,(?=\d{3}(\D|$))/g, "");
  const validCap = !budget || validVolume(budget);
  const valid = validWork && validCap;
  const all: GuideRow[] = ranked.flatMap((row) => {
    const rate = rates.get(row.key);
    if (!rate) return [];
    return [{ ...row, rate, monthly: agent ? (row.taskCost ?? 0) * +tasks : rate.cost.total }];
  });
  const fits = valid && budget ? all.filter((row) => withinBudget(row.monthly, +budget)) : all;
  const picks = choosePicks(fits, rates, (key) => rates.get(key)!.cost.total);
  const byId = new Map(fits.map((row) => [rowId(row), row]));
  // One model can satisfy several rules. Show it once with every label it earned.
  const cards: { row: GuideRow; kinds: PickKind[] }[] = [];
  for (const kind of kinds) {
    const pick = picks[kind];
    if (!pick) continue;
    const row = byId.get(rowId(pick))!;
    const card = cards.find((c) => c.row === row);
    if (card) card.kinds.push(kind);
    else cards.push({ row, kinds: [kind] });
  }
  const top = cards[0]?.row;
  const value = cards.find((c) => c.kinds.includes("value"))?.row;
  const overlapping = new Set(overlapsTop(fits).map((row) => row.key)).size;
  // Every comparison on the page is against the best model that fits the budget.
  const leader = top?.rating ?? 0;
  const shown = expanded ? fits : fits.slice(0, visibleRows);
  const fields = agent
    ? [{ label: "Tasks per month", value: tasks, change: setTasks }]
    : [
        { label: "Input tokens per month (millions)", value: input, change: (v: string) => apply(v, output) },
        { label: "Output tokens per month (millions)", value: output, change: (v: string) => apply(input, v) },
      ];

  return (
    <>
      <p aria-live="polite" className="max-w-[46ch] text-xl leading-snug tracking-tight sm:text-2xl">
        {!validCap ? (
          "Enter a budget between $0 and $1,000,000, or leave it blank."
        ) : !validWork ? (
          "Enter a workload above zero to compare costs."
        ) : !top ? (
          "No ranked model fits this budget. Raise the budget or lower the workload."
        ) : (
          <>
            <strong className="font-semibold">{top.rate.name}</strong> is rated highest for {title}
            {budget ? " within this budget" : ""}.{" "}
            {value && value !== top && value.monthly < top.monthly && (
              <>
                <strong className="font-semibold">{value.rate.name}</strong>
                {agent && value.effort ? " at " + effortLabel(value.effort) : ""} costs{" "}
                {Math.round((1 - value.monthly / top.monthly) * 100)}% less
                {agent
                  ? " per task."
                  : ` and should win about ${winsPer100(value.rating, leader)} of 100 comparisons against it.`}
              </>
            )}
          </>
        )}
      </p>
      {valid && top && (basis || overlapping > 0) && (
        <p className="mt-3 max-w-[70ch] text-sm text-muted-foreground">
          {basis}{" "}
          {overlapping > 0 &&
            `The margin of error for first place overlaps with ${overlapping} other ${overlapping === 1 ? "model" : "models"}.`}
        </p>
      )}

      <div className="mt-7 grid gap-x-4 gap-y-3 sm:grid-cols-3">
        {[...fields, { label: "Monthly budget in USD (optional)", value: cap, change: setCap }].map(
          ({ label, value, change }) => (
            <label key={label} className="block text-sm">
              {label}
              <input
                className="mt-1 block w-full rounded-lg border bg-card px-3 py-2.5 font-mono text-base"
                // A number field reports half-typed input as empty, which would read as no budget.
                type={change === setCap ? "text" : "number"}
                inputMode="decimal"
                step="any"
                min="0"
                value={value}
                placeholder={label.startsWith("Monthly budget") ? "No limit" : undefined}
                onChange={(e) => change(e.target.value)}
              />
            </label>
          ),
        )}
      </div>

      {valid && cards.length > 0 && (
        <>
          <div className="mt-7 grid items-start gap-8 lg:grid-cols-[1fr_1.2fr]">
            <ul className="divide-y border-y">
              {cards.map(({ row, kinds }) => (
                <li key={rowId(row)} className="grid grid-cols-[1fr_auto] gap-x-4 py-4" data-pick={kinds.join(" ")}>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-primary">
                      {kinds.map((kind, i) => (i ? pickLabels[kind].name.toLowerCase() : pickLabels[kind].name)).join(", ")}
                    </p>
                    <Link
                      href={modelPath(row.rate)}
                      className="mt-0.5 block text-lg font-semibold tracking-tight hover:underline"
                    >
                      {row.rate.name}
                    </Link>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {pickLabels[kinds[0]].rule}
                      {kinds[0] !== "top" && !agent && `. Wins about ${winsPer100(row.rating, leader)} of 100 against first place`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-lg font-medium tabular-nums">
                      {agent ? money(row.taskCost ?? 0) : money(row.monthly)}
                    </p>
                    <p className="text-xs text-muted-foreground">{agent ? "per task" : "per month"}</p>
                    {row.effort && <p className="mt-1 text-xs text-muted-foreground">{effortLabel(row.effort)}</p>}
                  </div>
                </li>
              ))}
            </ul>
            <CostMap rows={fits} picks={cards.map((c) => c.row)} agent={agent} />
          </div>

          <h2 className="mb-1 mt-12 text-xl font-semibold tracking-tight">Full ranking</h2>
          <p className="mb-4 max-w-[75ch] text-sm text-muted-foreground">
            {agent
              ? "Each effort level is listed separately because it has its own cost. Per task is Arena’s median for completed agent tasks of every type."
              : "Each model appears once, at its best rated effort level. Higher effort uses more output tokens, so allow for that in your volume. Wins per 100 is our estimate from the rating gap, with a tie as half a win."}
          </p>
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-sm">
              <thead className="border-b text-left text-muted-foreground">
                <tr className="[&_th]:whitespace-nowrap [&_th]:px-4 [&_th]:py-3 [&_th]:font-medium">
                  <th scope="col">Model</th>
                  <th scope="col" className="text-right">
                    {agent ? "Index" : "Rating"}
                  </th>
                  {!agent && (
                    <th scope="col" className="text-right">
                      Wins per 100
                    </th>
                  )}
                  <th scope="col" className="text-right">
                    {agent ? "Sessions" : "Votes"}
                  </th>
                  <th scope="col" className="text-right">
                    Input / output per 1M
                  </th>
                  {agent && (
                    <th scope="col" className="text-right">
                      Per task
                    </th>
                  )}
                  <th scope="col" className="text-right">
                    Monthly
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {shown.map((row) => (
                  <tr
                    key={rowId(row)}
                    data-guide-row={row.key}
                    className="[&_td]:whitespace-nowrap [&_td]:px-4 [&_td]:py-2.5"
                  >
                    <th scope="row" className="min-w-52 px-4 py-2.5 text-left font-normal">
                      <span className="flex items-center gap-2.5">
                        <span
                          aria-hidden
                          className="size-5 shrink-0 bg-contain bg-center bg-no-repeat dark:rounded dark:bg-white"
                          style={{ backgroundImage: "url(" + JSON.stringify(logos[row.rate.provider]) + ")" }}
                        />
                        <span>
                          <Link className="font-medium hover:underline" href={modelPath(row.rate)}>
                            {row.rate.name}
                          </Link>
                          <span className="block text-xs text-muted-foreground">
                            {providers[row.rate.provider].name}
                            {row.effort && ", " + effortLabel(row.effort)}
                          </span>
                        </span>
                      </span>
                    </th>
                    <td className="text-right font-mono tabular-nums">
                      {Math.round(row.rating)}
                      <span className="text-xs text-muted-foreground">
                        {" "}
                        ±{Math.round((row.upper - row.lower) / 2)}
                      </span>
                    </td>
                    {!agent && (
                      <td className="text-right font-mono tabular-nums">
                        {row.rating === leader ? "First" : winsPer100(row.rating, leader)}
                      </td>
                    )}
                    <td className="text-right font-mono tabular-nums">{formatTokens(row.votes)}</td>
                    <td className="text-right font-mono tabular-nums">
                      {formatRate(row.rate.input)} / {formatRate(row.rate.output)}
                    </td>
                    {agent && (
                      <td className="text-right font-mono tabular-nums">{money(row.taskCost ?? 0)}</td>
                    )}
                    <td className="text-right font-mono font-medium tabular-nums">{money(row.monthly)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {fits.length > visibleRows && (
            <button
              type="button"
              className="mt-3 rounded-lg border bg-card px-4 py-2 text-sm font-medium hover:border-primary"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? "Show fewer models" : `Show all ${fits.length} ${agent ? "results" : "models"}`}
            </button>
          )}
        </>
      )}
    </>
  );
}
