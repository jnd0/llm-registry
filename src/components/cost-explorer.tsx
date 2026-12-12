"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowDownUp,
  Check,
  ChevronDown,
  CircleHelp,
  Gift,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import prices from "@/data/prices.json";
import { monthlyCost, rateKey, providers, creditLink } from "@/lib/pricing";
import styles from "./cost-explorer.module.css";

const presets = [
  ["Prototype", 1, 0.25],
  ["Startup", 10, 2],
  ["Scale", 100, 25],
] as const;
const defaults = [
  "openai/gpt-6.1-sol",
  "anthropic/claude-opus-5-5",
  "google/gemini-4-hydrogen",
  "deepseek/deepseek-v4-pro",
  "mistral/mistral-large-4",
];
const keys = prices.rates.map(rateKey);
const initial = defaults.filter((id) => keys.includes(id));
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const perMillion = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 6,
});
const tokens = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
const money = (n: number) => (n > 0 && n < 0.01 ? "<$0.01" : usd.format(n));
const maxModels = 6;

export function CostExplorer({
  logos,
  sponsor,
}: {
  logos: Record<string, string>;
  sponsor: { url: string; name: string } | null;
}) {
  useEffect(() => {
    // Keep bookmarks to the former global leaderboard working.
    const params = new URLSearchParams(location.search);
    if (
      ["q", "sort", "dir", "license", "domain", "source", "verification", "page", "compare", "coverage"].some(
        (key) => params.has(key),
      )
    ) {
      location.replace("/leaderboard" + location.search);
    }
  }, []);
  const [input, setInput] = useState("10"),
    [output, setOutput] = useState("2");
  const [selected, setSelected] = useState(initial.length ? initial : keys.slice(0, 5));
  const [query, setQuery] = useState("");
  const [provider, setProvider] = useState("");
  const [feature, setFeature] = useState<"" | "tools" | "vision" | "open">("");
  const [sort, setSort] = useState("selection");
  const [limit, setLimit] = useState(12);
  const [notice, setNotice] = useState("");
  const [budget, setBudget] = useState("");
  const valid = (s: string) =>
    s.trim() !== "" && Number.isFinite(Number(s)) && Number(s) >= 0 && Number(s) <= 1000000;
  const ready = valid(input) && valid(output);
  const rows = prices.rates.map((r) => ({
    ...r,
    key: rateKey(r),
    cost: monthlyCost(r, ready ? +input : 0, ready ? +output : 0),
  }));
  const chart = rows
    .filter((r) => selected.includes(r.key))
    .sort((a, b) => a.cost.total - b.cost.total || a.key.localeCompare(b.key, "en"));
  const max = chart.at(-1)?.cost.total || 1;
  const visible = rows
    .filter(
      (r) =>
        (!provider || r.provider === provider) &&
        (!feature || r[feature]) &&
        (budget === "" || !ready || r.cost.total <= Number(budget) + 1e-9) &&
        [r.name, r.key, providers[r.provider].name]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name, "en");
      if (sort === "context") return b.context - a.context;
      if (sort === "selection") {
        const order = Number(selected.includes(b.key)) - Number(selected.includes(a.key));
        if (order) return order;
      }
      return a.cost.total - b.cost.total;
    });
  function toggle(key: string) {
    setNotice("");
    if (selected.includes(key)) setSelected(selected.filter((k) => k !== key));
    else if (selected.length < maxModels) setSelected([...selected, key]);
    else setNotice("Remove a model from the chart before adding another. You can compare six at a time.");
  }
  function reset() {
    setProvider("");
    setQuery("");
    setBudget("");
    setFeature("");
    setLimit(12);
    setSort("selection");
    setNotice("");
  }
  function logo(id: string) {
    return (
      <span
        aria-hidden="true"
        className={styles.mark}
        style={{ backgroundImage: logos[id] ? "url(" + JSON.stringify(logos[id]) + ")" : undefined }}
      >
        {!logos[id] && providers[id].name[0]}
      </span>
    );
  }
  return (
    <div className={styles.explorer}>
      <div className={styles.workbench}>
        <section className={styles.inputs}>
          <div className={styles.between}>
            <h2>
              <SlidersHorizontal size={17} /> Monthly usage
            </h2>
            <button
              aria-label="Reset calculator and model selection"
              title="Reset calculator"
              onClick={() => {
                setInput("10");
                setOutput("2");
                setSelected(initial.length ? initial : keys.slice(0, 5));
                reset();
              }}
            >
              <RotateCcw size={16} />
            </button>
          </div>
          <div className={styles.presets}>
            {presets.map(([name, i, o]) => (
              <button
                key={name}
                aria-pressed={+input === i && +output === o}
                onClick={() => {
                  setInput(String(i));
                  setOutput(String(o));
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <div className={styles.fields}>
            {(
              [
                ["Input tokens", input, setInput],
                ["Output tokens", output, setOutput],
              ] as const
            ).map(([label, value, change]) => (
              <label key={label}>
                {label}
                <span>
                  <input
                    aria-label={label + " in millions"}
                    type="number"
                    min="0"
                    max="1000000"
                    step="any"
                    inputMode="decimal"
                    value={value}
                    aria-invalid={!valid(value)}
                    onChange={(e) => change(e.target.value)}
                  />
                  million
                </span>
              </label>
            ))}
          </div>
          {!ready ? (
            <p role="alert">Enter a non-negative volume of up to one trillion tokens per field.</p>
          ) : (
            <details>
              <summary>
                <CircleHelp size={14} /> How estimates work
              </summary>
              Monthly input and output in millions × their respective USD rates. Standard text only. Excludes
              cache, tools, long-context tiers, discounts and taxes. Presets are examples.
            </details>
          )}
        </section>
        <section className={styles.chart}>
          <div className={styles.between}>
            <h2>Estimated monthly cost</h2>
            <div className={styles.legend}>
              <span>Input</span>
              <span>Output</span>
            </div>
          </div>
          <div className={styles.bars} aria-live="polite">
            {!chart.length ? (
              <p>Choose a model in the directory below.</p>
            ) : (
              chart.map((row) => (
                <div className={styles.barRow} key={row.key}>
                  <span className={styles.name}>
                    {logo(row.provider)}
                    <span title={row.key}>{row.name}</span>
                  </span>
                  <div
                    className={styles.track}
                    title={
                      ready
                        ? "Input " + money(row.cost.input) + " · Output " + money(row.cost.output)
                        : undefined
                    }
                  >
                    <i style={{ width: (row.cost.input / max) * 100 + "%" }} />
                    <i style={{ width: (row.cost.output / max) * 100 + "%" }} />
                  </div>
                  <strong>{ready ? money(row.cost.total) : "—"}</strong>
                  <button onClick={() => toggle(row.key)} aria-label={"Remove " + row.name + " from chart"}>
                    <X size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
          <div className={styles.chartBottom}>
            <a href="#rates">
              <Plus size={15} /> Choose models
            </a>
            <span>
              {selected.length} / {maxModels} selected
            </span>
          </div>
        </section>
      </div>
      <div className={styles.credit}>
        <Gift size={17} />
        <span>Building a startup?</span>
        <a href="https://startup-perks.com/?category=ai&utm_source=llm-registry&utm_medium=referral&utm_campaign=pricing">
          Explore AI credits on StartupPerks <ArrowUpRight size={14} />
        </a>
        {sponsor ? (
          <a href={sponsor.url} rel="sponsored noopener" target="_blank">
            Sponsored by {sponsor.name} <ArrowUpRight size={14} />
          </a>
        ) : (
          <Link href="/partners">
            Sponsor this tool <ArrowUpRight size={14} />
          </Link>
        )}
      </div>
      <section id="rates" className={styles.rates}>
        <div className={styles.between}>
          <h2>
            Model directory <span>{visible.length}</span>
          </h2>
          <label className={styles.sort}>
            <ArrowDownUp size={14} />
            <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="selection">Selected first</option>
              <option value="cost">Lowest cost</option>
              <option value="context">Largest context</option>
              <option value="name">Model A–Z</option>
            </select>
            <ChevronDown size={14} />
          </label>
        </div>
        <div className={styles.filters}>
          <label>
            <Search size={17} />
            <input
              type="search"
              placeholder="Search models…"
              aria-label="Search pricing"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label>
            <select aria-label="Provider" value={provider} onChange={(e) => setProvider(e.target.value)}>
              <option value="">All providers</option>
              {Object.entries(providers).map(([key, p]) => (
                <option key={key} value={key}>
                  {p.name}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </label>
          <label>
            <select
              aria-label="Capability"
              value={feature}
              onChange={(e) => setFeature(e.target.value as typeof feature)}
            >
              <option value="">All features</option>
              <option value="vision">Vision input</option>
              <option value="tools">Tool calling</option>
              <option value="open">Open weights</option>
            </select>
            <ChevronDown size={15} />
          </label>
          <label>
            ${" "}
            <input
              type="number"
              min="0"
              step="any"
              aria-label="Monthly budget in USD"
              placeholder="Max / month"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />
          </label>
        </div>
        {notice && (
          <p className={styles.notice} role="alert">
            {notice} <a href="#main-content">View chart ↑</a>
          </p>
        )}
        {budget !== "" && Number(budget) < 0 && <p role="alert">Budget must be positive or zero.</p>}
        <div className={styles.table}>
          <div className={styles.head}>
            <span>Model</span>
            <span>Context</span>
            <span>Input / 1M</span>
            <span>Output / 1M</span>
            <span>Monthly cost</span>
            <span>Links</span>
          </div>
          {visible.slice(0, limit).map((row) => {
            const link = creditLink(row.provider, "calculator"),
              picked = selected.includes(row.key);
            return (
              <div key={row.key} className={styles.row} data-picked={picked}>
                <button
                  aria-pressed={picked}
                  onClick={() => toggle(row.key)}
                  title={row.key}
                  aria-label={"Compare " + row.name + " on " + providers[row.provider].name}
                >
                  <span className={styles.tick}>{picked ? <Check size={13} /> : <Plus size={13} />}</span>
                  {logo(row.provider)}
                  <span>
                    {row.name}
                    <small>{providers[row.provider].name}</small>
                  </span>
                </button>
                <span data-label="Context">{tokens.format(row.context)}</span>
                <span data-label="Input / 1M">{perMillion.format(row.input)}</span>
                <span data-label="Output / 1M">{perMillion.format(row.output)}</span>
                <strong>{ready ? money(row.cost.total) : "—"}</strong>
                <div>
                  {link && (
                    <a
                      href={link}
                      aria-label={providers[row.provider].name + " startup credits"}
                      title="Startup credits"
                    >
                      <Gift size={16} />
                    </a>
                  )}
                  <a
                    href={providers[row.provider].url}
                    aria-label={providers[row.provider].name + " pricing"}
                    title="Provider pricing"
                  >
                    <ArrowUpRight size={17} />
                  </a>
                </div>
              </div>
            );
          })}
          {!visible.length && (
            <div className={styles.more}>
              No matches. <button onClick={reset}>Clear filters</button>
            </div>
          )}
        </div>
        {visible.length > limit && (
          <div className={styles.more}>
            <button onClick={() => setLimit(limit + 20)}>
              Show more models <ChevronDown size={16} />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
