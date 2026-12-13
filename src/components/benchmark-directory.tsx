"use client";
import { useState } from "react";
import { Search, ArrowUpRight } from "lucide-react";
import Link from "next/link";

type Entry = {
  name: string;
  id: string;
  category: string;
  domain: string;
  description: string;
  count: number;
};
export function BenchmarkDirectory({ items }: { items: Entry[] }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const groups = [...new Set(items.map((i) => i.domain))].sort();
  const filtered = items.filter(
    (b) =>
      (!group || b.domain === group) &&
      [b.name, b.category, b.id, b.description].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <div className="flex flex-col sm:flex-row gap-3">
        <label className="flex flex-1 items-center gap-3 bg-card border rounded-xl px-4">
          <Search className="text-muted-foreground" size={18} />
          <input
            className="w-full py-3 text-sm"
            type="search"
            aria-label="Search benchmarks"
            placeholder="Search by benchmark, task or category…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          className="rounded-xl bg-card py-3 px-4 border text-sm"
          aria-label="Benchmark domain"
          value={group}
          onChange={(e) => setGroup(e.target.value)}
        >
          <option value="">All domains</option>
          {groups.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </div>
      <div className="rounded-2xl border bg-card divide-y">
        {filtered.map((b) => (
          <Link
            key={b.id}
            href={"/benchmark/" + b.id}
            className="grid sm:grid-cols-[minmax(0,1fr)_135px_100px_18px] gap-2 sm:gap-6 px-5 py-4 items-center hover:bg-primary/5"
          >
            <div className="break-words">
              <h2 className="font-semibold">{b.name}</h2>
              <p className="text-muted-foreground text-sm line-clamp-2">{b.description}</p>
            </div>
            <span className="text-sm text-primary">{b.category}</span>
            <span className="text-xs text-muted-foreground font-mono sm:text-right">{b.count} {b.count === 1 ? "model" : "models"}</span>
            <ArrowUpRight size={16} className="hidden sm:block" />
          </Link>
        ))}
        {!filtered.length && (
          <p className="p-6">
            No matches.{" "}
            <button
              className="text-primary underline"
              onClick={() => {
                setGroup("");
                setQuery("");
              }}
            >
              Reset search
            </button>
          </p>
        )}
      </div>
    </>
  );
}
