"use client";
import { useMemo, useSyncExternalStore } from "react";

// The first client render must match the static HTML, including default columns.
function subscribe(listener: () => void) {
  window.addEventListener("popstate", listener);
  window.addEventListener("rankingchange", listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener("rankingchange", listener);
  };
}
export function useRankingQuery() {
  const query = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => "",
  );
  return useMemo(() => new URLSearchParams(query), [query]);
}
export function updateFilters(changes: Record<string, string | null>) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (url.href === location.href) return;
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event("rankingchange"));
}
