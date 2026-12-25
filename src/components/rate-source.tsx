"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import prices from "@/data/prices.json";
import { displayDate, offPeakNote, providers } from "@/lib/pricing";

export function OffPeakNote() {
  return (
    <p className="text-xs text-muted-foreground">
      {offPeakNote}{" "}
      <a className="underline underline-offset-2" href={providers.deepseek.url}>
        Check hours
      </a>
    </p>
  );
}

export function RateSource({ flash = false }: { flash?: boolean }) {
  const [stale, setStale] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      setStale(Date.now() - Date.parse(prices.checked) > 14 * 86400000),
    );
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
      <span
        className={stale ? "size-1.5 rounded-full bg-amber-500" : "size-1.5 rounded-full bg-emerald-500"}
      />
      Rates checked <time dateTime={prices.checked}>{displayDate(prices.checked)}</time> against
      <a
        className="inline-flex items-center gap-0.5 hover:text-primary underline underline-offset-2"
        href={prices.source}
      >
        models.dev <ArrowUpRight size={12} />
      </a>
      {flash && prices.checked < "2027-01-01" && (
        <a className="basis-full text-amber-700 dark:text-amber-400 underline" href="https://aistudio.google.com/docs/pricing#gemini-3.8-flash">
          Gemini 3.6 and 3.8 Flash estimates use Jan 1, 2027 rates. Google lists $0.75 input and $3.75 output per million through Dec 31.
        </a>
      )}
      {stale && (
        <span className="text-amber-700 dark:text-amber-400">
          Over two weeks old. Confirm rates with the provider.
        </span>
      )}
    </p>
  );
}
