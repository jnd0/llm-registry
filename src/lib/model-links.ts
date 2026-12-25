import links from "../data/model-links.json";
import prices from "../data/prices.json";

// Every alias has been checked against the exact release and deployment.
// If the price feed drops that deployment, restore the historical URL.
const rates = new Map(prices.rates.map((rate) => [rate.provider + "/" + rate.id, rate]));
export const linkedRates = new Map(
  Object.entries(links).flatMap(([id, key]) => {
    const rate = rates.get(key);
    return rate ? [[id, rate] as const] : [];
  }),
);

export function researchPath(id: string) {
  const rate = linkedRates.get(id);
  return rate ? "/models/" + rate.provider + "/" + rate.id : "/model/" + id;
}
