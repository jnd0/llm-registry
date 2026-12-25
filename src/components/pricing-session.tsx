"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import prices from "@/data/prices.json";
import { maxModels, monthlyCost, rateKey, readComparison, validVolume, type Rate } from "@/lib/pricing";

const examples = [
  "openai/gpt-6.3-astra",
  "anthropic/claude-opus-5-5",
  "google/gemini-4-neon",
  "xai/grok-4.7",
  "deepseek/deepseek-v4-pro",
  "mistral/mistral-large-4",
  "groq/openai/gpt-oss-120b",
];

function initialModels(rates: Rate[]) {
  const keys = new Set(rates.map(rateKey));
  const selected = examples.filter((key) => keys.has(key));
  // Prefer distinct rate tiers to aliases on provider pages.
  const tiers = new Map<string, string>();
  for (const rate of rates.toSorted((a, b) => (b.released ?? "").localeCompare(a.released ?? ""))) {
    const tier = rate.input + "/" + rate.output;
    if (!tiers.has(tier) || selected.includes(rateKey(rate))) tiers.set(tier, rateKey(rate));
  }
  return [...new Set([...selected, ...tiers.values(), ...keys])].slice(0, 5);
}

const defaultUsage = { input: "10", output: "2" };
function usePricingState() {
  const pathname = usePathname();
  const provider = pathname.startsWith("/pricing/") ? pathname.split("/")[2] : "";
  const rates = provider ? prices.rates.filter((r) => r.provider === provider) : prices.rates;
  const [usage, setUsage] = useState(defaultUsage);
  const [selection, setSelection] = useState(() => ({ provider, keys: initialModels(rates) }));
  const [notice, setNotice] = useState("");
  // Keep the same shortlist when moving from one provider into the full catalog.
  const scoped = !provider || selection.provider === provider;
  const selected = scoped ? selection.keys : initialModels(rates);
  const { input, output } = usage;
  const ready = validVolume(input) && validVolume(output);
  const rows = rates.map((r) => ({
    ...r,
    key: rateKey(r),
    cost: monthlyCost(r, ready ? +input : 0, ready ? +output : 0),
  }));

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (
      pathname === "/" &&
      ["q", "sort", "dir", "license", "domain", "source", "verification", "page", "compare", "coverage"].some(
        (key) => params.has(key),
      )
    ) {
      location.replace("/leaderboard" + location.search);
      return;
    }
    if (pathname === "/compare" && (params.has("models") || params.has("category"))) {
      location.replace("/archive/compare" + location.search);
      return;
    }
    const options = provider ? prices.rates.filter((r) => r.provider === provider) : prices.rates;
    const shared = readComparison(params, options);
    const frame = requestAnimationFrame(() => {
      if (shared) {
        setUsage({ input: shared.input, output: shared.output });
        setSelection({ provider, keys: shared.selected });
        setNotice(shared.missing ? "Some shared models are unavailable in this pricing snapshot." : "");
      } else if (provider) {
        setSelection((current) =>
          current.provider === provider ? current : { provider, keys: initialModels(options) },
        );
        setNotice("");
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, provider]);

  function select(keys: string[]) {
    setSelection({ provider, keys });
    setNotice("");
  }
  function toggle(key: string) {
    if (selected.includes(key)) select(selected.filter((k) => k !== key));
    else if (selected.length < maxModels) select([...selected, key]);
  }
  function reset() {
    setUsage(defaultUsage);
    select(initialModels(rates));
  }
  return {
    input,
    output,
    ready,
    rows,
    selected,
    notice,
    select,
    toggle,
    reset,
    apply: (input: string, output: string) => setUsage({ input, output }),
  };
}
const PricingContext = createContext<ReturnType<typeof usePricingState> | null>(null);

export function PricingSession({ children }: { children: ReactNode }) {
  return <PricingContext.Provider value={usePricingState()}>{children}</PricingContext.Provider>;
}

export function usePricing() {
  const context = useContext(PricingContext);
  if (!context) throw new Error("PricingSession is missing");
  return context;
}
