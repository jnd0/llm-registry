import { trackAction } from "@/lib/track-action";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ArrowDownUp, Rss, Check, ChevronDown, Download, Plus, Search } from "lucide-react";
import {
  formatRate,
  newestReleases,
  matchesPrice,
  displayDate,
  modelPath,
  maxModels,
  money,
  pricingCsv,
  providerLabel,
  providers,
  type CostRow,
} from "@/lib/pricing";
import prices from "@/data/prices.json";
import styles from "./cost-explorer.module.css";

const tokens = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });

export function RateDirectory({
  rows,
  ready,
  selected,
  toggle,
  logo,
  checked,
  input,
  output,
}: {
  rows: CostRow[];
  ready: boolean;
  selected: string[];
  toggle: (key: string) => void;
  logo: (id: string) => React.ReactNode;
  checked: string;
  input: string;
  output: string;
}) {
  const single = rows.every((row) => row.provider === rows[0].provider);
  const [query, setQuery] = useState("");
  const [provider, setProvider] = useState("");
  const [feature, setFeature] = useState<"" | "tools" | "vision" | "open" | "reasoning">("");
  const [sort, setSort] = useState("selection");
  const [limit, setLimit] = useState(single ? rows.length : 12);
  const [notice, setNotice] = useState("");
  const [budget, setBudget] = useState("");
  const latest = single ? [] : newestReleases(rows, prices.checked);
  const highlights = latest
    .filter((r, i) => latest.findIndex((m) => m.provider === r.provider) === i)
    .slice(0, 4);
  const visible = rows
    .filter(
      (r) =>
        (sort !== "chosen" || selected.includes(r.key)) &&
        (!provider || r.provider === provider) &&
        (!feature || r[feature]) &&
        (budget === "" || !ready || r.cost.total <= Number(budget) + 1e-9) &&
        matchesPrice(query, r.key, providers[r.provider].name + " " + r.name),
    )
    .sort((a, b) => {
      if (sort === "released") return (b.released ?? "").localeCompare(a.released ?? "");
      if (sort === "name") return a.name.localeCompare(b.name, "en");
      if (sort === "context") return b.context - a.context;
      if (sort === "selection") {
        const order = Number(selected.includes(b.key)) - Number(selected.includes(a.key));
        if (order) return order;
        if (!selected.includes(a.key)) return (b.released ?? "").localeCompare(a.released ?? "");
      }
      return a.cost.total - b.cost.total;
    });
  function reset() {
    setProvider("");
    setQuery("");
    setBudget("");
    setFeature("");
    setLimit(single ? rows.length : 12);
    setSort("selection");
    setNotice("");
  }

  function download() {
    const href = URL.createObjectURL(
      new Blob([pricingCsv(visible, input, output, checked)], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = href;
    a.download = "llm-registry-pricing.csv";
    a.click();
    trackAction("csv");
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
  return (
    <>
      {highlights.length > 0 && (
        <section aria-label="Recent releases" className={styles.releases}>
          <div>
            <h2>Recent releases</h2>
            <div className="flex gap-4 items-center text-xs">
              <a
                className="text-primary font-medium"
                href="#rates"
                onClick={() => {
                  reset();
                  setSort("released");
                }}
              >
                View all ↓
              </a>
              <a
                className="text-muted-foreground flex gap-1 items-center"
                href="/releases.xml"
                title="Subscribe to model releases"
                aria-label="Model releases RSS feed"
              >
                <Rss size={13} />
                RSS
              </a>
            </div>
          </div>
          {highlights.map((r) => (
            <Link key={r.key} href={modelPath(r)} prefetch={false}>
              {logo(r.provider)}
              <span>
                <strong>{r.name}</strong>
                <small>
                  <time dateTime={r.released!}>{displayDate(r.released!)}</time>
                </small>
              </span>
            </Link>
          ))}
        </section>
      )}
      <section id="rates" className={styles.rates}>
        <div className={styles.between}>
          <h2>
            API prices <span title="API listings">{visible.length}</span>
          </h2>
          <div className={styles.actions}>
            <Link className="text-primary font-medium" href="/compare">
              Compare selected ({selected.length}) →
            </Link>
            <button
              onClick={download}
              disabled={!ready || !visible.length}
              title={"Export all " + visible.length + " matching models"}
            >
              <Download size={15} />
              Export CSV
            </button>
          </div>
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
          {!single && (
            <label>
              <select aria-label="Provider" value={provider} onChange={(e) => setProvider(e.target.value)}>
                <option value="">All providers</option>
                {Object.entries(providers)
                  .sort(([, a], [, b]) => a.name.localeCompare(b.name, "en"))
                  .map(([key, p]) => (
                    <option key={key} value={key}>
                      {p.name}
                    </option>
                  ))}
              </select>
              <ChevronDown size={15} />
            </label>
          )}
          <label>
            <select
              aria-label="Capability"
              value={feature}
              onChange={(e) => setFeature(e.target.value as typeof feature)}
            >
              <option value="">All features</option>
              <option value="vision">Vision input</option>
              <option value="tools">Tool calling</option>
              <option value="reasoning">Reasoning</option>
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
          <label className={styles.sort}>
            <ArrowDownUp size={14} />
            <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="selection">Selected first</option>
              <option value="chosen">Selected only</option>
              <option value="released">Newest first</option>
              <option value="cost">Lowest cost</option>
              <option value="context">Largest context</option>
              <option value="name">Model A–Z</option>
            </select>
            <ChevronDown size={14} />
          </label>
        </div>
        {notice && selected.length === maxModels && (
          <p className={styles.notice} role="alert">
            {notice} <a href="#calculator">View chart ↑</a>
          </p>
        )}
        {budget !== "" && Number(budget) < 0 && <p role="alert">Budget must be positive or zero.</p>}
        <div className={styles.table}>
          <div className={styles.head}>
            <span>Model</span>
            <span>Context</span>
            <span>Input / 1M</span>
            <span>Output / 1M</span>
            <span>Monthly USD</span>
            <span>Source</span>
          </div>
          {visible.slice(0, limit).map((row) => {
            const picked = selected.includes(row.key);
            return (
              <div key={row.key} className={styles.row} data-picked={picked}>
                <div className={styles.modelCell}>
                  <button
                    aria-pressed={picked}
                    onClick={() => {
                      if (!picked && selected.length === maxModels)
                        setNotice(
                          "Remove a model from the chart before adding another. You can compare six at a time.",
                        );
                      else {
                        toggle(row.key);
                        setNotice("");
                      }
                    }}
                    title={row.key}
                    aria-label={"Compare " + row.name + " on " + providers[row.provider].name}
                  >
                    <span className={styles.tick}>{picked ? <Check size={13} /> : <Plus size={13} />}</span>
                  </button>
                  <Link href={modelPath(row)} prefetch={false}>
                    {logo(row.provider)}
                    <span>
                      {row.name}
                      <small>
                        {providerLabel(row)}
                        {row.released && (
                          <>
                            {" "}
                            · <time dateTime={row.released}>{displayDate(row.released)}</time>
                          </>
                        )}
                      </small>
                    </span>
                  </Link>
                </div>
                <span data-label="Context">{tokens.format(row.context)}</span>
                <span data-label="Input / 1M">{formatRate(row.input)}</span>
                <span data-label="Output / 1M">{formatRate(row.output)}</span>
                <strong>{ready ? money(row.cost.total) : "—"}</strong>
                <div>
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
    </>
  );
}
