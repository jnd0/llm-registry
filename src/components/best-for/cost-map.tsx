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
  const byCost = plotted.toSorted((a, b) => cost(a) - cost(b));
  const position = byCost.findIndex((row) => rowId(row) === active);
  const current = byCost[position];
  const index = Math.max(position, 0);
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
        // One tab stop for the whole map. Arrow keys step through results by cost.
        role="slider"
        tabIndex={0}
        aria-label="Results by cost, cheapest first"
        aria-valuemin={1}
        aria-valuemax={byCost.length}
        aria-valuenow={index + 1}
        aria-valuetext={describe(current ?? byCost[0])}
        onKeyDown={(event) => {
          const last = byCost.length - 1;
          const target = {
            ArrowRight: index + 1,
            ArrowUp: index + 1,
            ArrowLeft: index - 1,
            ArrowDown: index - 1,
            Home: 0,
            End: last,
          }[event.key];
          if (target === undefined) return;
          event.preventDefault();
          setActive(rowId(byCost[Math.min(Math.max(target, 0), last)]));
        }}
        onFocus={() => current || setActive(rowId(byCost[0]))}
        className="relative mt-4 h-72 border-b border-l outline-offset-4 focus-visible:outline-2 focus-visible:outline-primary"
        onMouseLeave={(event) => document.activeElement !== event.currentTarget && setActive(null)}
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
                  (current === row ? "outline-2 outline-foreground " : "") +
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
        {current ? describe(current) : `Cost ${unit}, on a log scale. Point at a dot, or use the arrow keys, for its model.`}
      </p>
    </figure>
  );
}
