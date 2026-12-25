import { isDeepStrictEqual } from "node:util";
import { rateKey } from "../src/lib/pricing.ts";

export function hasCatalogChanges(previous, next) {
  return !isDeepStrictEqual(previous.rates, next.rates);
}

export function shouldRefresh(previous, next) {
  return (
    hasCatalogChanges(previous, next) ||
    Date.parse(next.checked) - Date.parse(previous.checked) >= 7 * 86400000
  );
}

export function reviewSummary(previous, next) {
  const before = new Map(previous.rates.map((r) => [rateKey(r), r]));
  const added = [],
    changed = [],
    metadata = [];
  for (const rate of next.rates) {
    const key = rateKey(rate);
    const old = before.get(key);
    if (!old) added.push(key);
    else if (old.input !== rate.input || old.output !== rate.output)
      changed.push(key + "  " + old.input + " / " + old.output + " → " + rate.input + " / " + rate.output);
    else if (!isDeepStrictEqual(old, rate)) metadata.push(key);
    before.delete(key);
  }
  return (
    [
      "Checked " +
        next.rates.length +
        " API listings against [models.dev](" +
        next.source +
        ") on " +
        next.checked +
        ".",
      "Review additions, removals and price changes before publishing. Prices are USD per million input / output tokens.",
      ...[
        ["Added", added],
        ["Removed", [...before.keys()]],
        ["Price changes", changed],
        ["Other updates", metadata],
      ].map(
        ([heading, items]) =>
          "### " + heading + " (" + items.length + ")\n" + items.map((item) => "- `" + item + "`").join("\n"),
      ),
    ].join("\n\n") + "\n"
  );
}

// Retain the previous observation only when the listing's rates change.
// Discard history when a host reassigns an ID or removes the deployment.
export function priceHistory(history, previous, next) {
  const before = new Map(previous.rates.map((rate) => [rateKey(rate), rate]));
  const result = {};
  for (const rate of next.rates) {
    const key = rateKey(rate);
    const old = before.get(key);
    if (!old || old.canonical !== rate.canonical || old.name !== rate.name) continue;
    const points = history[key] ?? [];
    if (old.input !== rate.input || old.output !== rate.output) {
      result[key] = [...points, { checked: previous.checked, input: old.input, output: old.output }];
    } else if (points.length) result[key] = points;
  }
  return result;
}
