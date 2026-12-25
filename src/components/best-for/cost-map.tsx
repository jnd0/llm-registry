"use client";

import { useState } from "react";
import { money } from "@/lib/pricing";
import { effortLabel } from "@/lib/picks";
import { rowId, type GuideRow } from "./use-case-guide";

const steps = [1, 3];
function ticks(min: number, max: number) {
  const result: number[] = [];
  for (let power = Math.floor(Math.log10(min)); power <= Math.ceil(Math.log10(max)); power++)
    for (const step of steps) {
      const tick = step * 10 ** power;
      // Leave room for the label at either edge.
      if (tick >= min * 1.15 && tick <= max / 1.15) result.push(tick);
    }
  // Keep whole powers of ten when both steps would crowd the axis.
  return result.length > 5 ? result.filter((tick) => Number.isInteger(Number(Math.log10(tick).toFixed(6)))) : result;
}

/** Cost on a log scale against rating. The table below it holds the same values. */
export function CostMap({ rows, picks, agent }: { rows: GuideRow[]; picks: GuideRow[]; agent: boolean }) {
  const [active, setActive] = useState<string | null>(null);
  const cost = (row: GuideRow) => (agent ? (row.taskCost ?? 0) : row.monthly);
  const plotted = rows.filter((row) => cost(row) > 0);
  // Look the row up again, as its cost changes with the workload and a budget can remove it.
  const current = plotted.find((row) => rowId(row) === active);
  if (plotted.length < 3) return null;
  const costs = plotted.map(cost);
  const ratings = plotted.map((row) => row.rating);
  const low = Math.min(...costs) / 1.5;
  const high = Math.max(...costs) * 1.5;
  const span = Math.max(...ratings) - Math.min(...ratings) || 1;
  const floor = Math.min(...ratings) - span * 0.06;
  const ceiling = Math.max(...ratings) + span * 0.09;
  const x = (value: number) => ((Math.log(value) - Math.log(low)) / (Math.log(high) - Math.log(low))) * 100;
  const y = (rating: number) => ((ceiling - rating) / (ceiling - floor)) * 100;
  const unit = agent ? "per task" : "per month";
  const describe = (row: GuideRow) =>
    `${row.rate.name}${row.effort ? ", " + effortLabel(row.effort) : ""}: rated ${Math.round(row.rating)}, ${money(cost(row))} ${unit}`;

  return (
    <figure className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">
      <figcaption className="text-sm">
        <span className="font-semibold">Rating against cost</span>
        <span className="block text-muted-foreground">Higher is better. Further left is cheaper.</span>
      </figcaption>
      <div
        role="img"
        aria-label={`${plotted.length} results by rating and cost ${unit}. ${picks.map(describe).join(". ")}.`}
        className="relative mt-4 h-72 border-b border-l"
        onMouseLeave={() => setActive(null)}
      >
        {ticks(low, high).map((tick) => (
          <span
            key={tick}
            className="absolute inset-y-0 border-l border-border/60"
            style={{ left: x(tick) + "%" }}
          />
        ))}
        {plotted.map((row) => {
          const picked = picks.includes(row);
          return (
            <span
              key={rowId(row)}
              onMouseEnter={() => setActive(rowId(row))}
              onClick={() => setActive(rowId(row))}
              className={"absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center " + (picked ? "z-10" : "")}
              style={{ left: x(cost(row)) + "%", top: y(row.rating) + "%" }}
            >
              <span
                className={
                  "rounded-full ring-2 ring-card " +
                  (picked ? "size-3 bg-primary" : current === row ? "size-2.5 bg-foreground" : "size-2 bg-muted-foreground/45")
                }
              />
            </span>
          );
        })}
        {picks.map((row) => {
          const left = x(cost(row));
          const before = left > 55;
          return (
            <span
              key={rowId(row)}
              className="pointer-events-none absolute z-20 -translate-y-1/2 whitespace-nowrap rounded bg-card/85 px-1 text-xs font-medium"
              style={{
                top: y(row.rating) + "%",
                ...(before ? { right: `calc(${100 - left}% + 10px)` } : { left: `calc(${left}% + 10px)` }),
              }}
            >
              {row.rate.name}
            </span>
          );
        })}
      </div>
      <div aria-hidden className="relative mt-1.5 h-4 font-mono text-xs text-muted-foreground">
        {ticks(low, high).map((tick) => (
          <span key={tick} className="absolute -translate-x-1/2" style={{ left: x(tick) + "%" }}>
            ${tick < 1 ? tick.toFixed(2) : tick.toLocaleString("en-US")}
          </span>
        ))}
      </div>
      <p className="mt-2 min-h-5 text-xs text-muted-foreground">
        {current ? describe(current) : `Cost ${unit}, on a log scale. Point at a dot for its model.`}
      </p>
    </figure>
  );
}
