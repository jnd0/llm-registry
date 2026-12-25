import "server-only";

import arena from "@/data/arena.json";
import links from "@/data/arena-models.json";
import prices from "@/data/prices.json";
import { choosePicks, rankModels, type BoardRow, type PickKind, type Ranked } from "@/lib/picks";
import { isOffPeak, monthlyCost, rateKey, type Rate } from "@/lib/pricing";
import { useCases, type UseCase } from "@/lib/use-cases";

type Board = { url: string; published: string; agent: boolean; rows: BoardRow[] };

export const arenaSource = { url: arena.source, license: arena.license };

// Off-peak rates are not a fair basis for a price ranking.
const standard = new Map<string, Rate>(prices.rates.filter((r) => !isOffPeak(r)).map((r) => [rateKey(r), r]));
export const defaultMonthly = (key: string) => monthlyCost(standard.get(key)!, 10, 2).total;
export const priceOf = (key: string) => standard.get(key)!;

export type Guide = UseCase & {
  data: Board;
  ranked: Ranked[];
  missing: string[];
  retired: string[];
  picks: Partial<Record<PickKind, Ranked>>;
};

export const guides: Guide[] = useCases.map((useCase) => {
  const data = (arena.boards as Record<string, Board>)[useCase.board];
  const { ranked, missing, retired } = rankModels(data.rows, links, standard);
  return { ...useCase, data, ranked, missing, retired, picks: choosePicks(ranked, standard, defaultMonthly) };
});

export const findGuide = (slug: string) => guides.find((guide) => guide.slug === slug);

// These estimates use announced rates that start on Jan 1, 2027. RateSource explains it.
export const usesUpcomingRate = (rows: (Ranked | undefined)[]) =>
  rows.some((row) => row && /gemini-3\.[68]-flash$/.test(row.key));

/** Every guide where this deployment holds a pick, at the default workload. */
export function picksForModel(key: string) {
  return guides.flatMap((guide) => {
    const kinds = (Object.keys(guide.picks) as PickKind[]).filter((kind) => guide.picks[kind]?.key === key);
    return kinds.length ? [{ guide, kinds }] : [];
  });
}
