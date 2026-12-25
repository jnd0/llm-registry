import links from "../data/model-links.json";
import prices from "../data/prices.json";

// Every alias has been checked against the exact release and deployment.
// A permanent redirect must outlive the rate. Keep these keys even after delisting.
export const deploymentKeys = new Map(Object.entries(links));
const rates = new Map(prices.rates.map((rate) => [rate.provider + "/" + rate.id, rate]));
export const linkedRates = new Map(
  Array.from(deploymentKeys).flatMap(([id, key]) => {
    const rate = rates.get(key);
    return rate ? [[id, rate] as const] : [];
  }),
);

export const archivedKeys = Array.from(deploymentKeys.values()).filter(key => !rates.has(key));

export function researchPath(id: string) {
  const key = deploymentKeys.get(id);
  return key ? "/models/" + key : "/model/" + id;
}
