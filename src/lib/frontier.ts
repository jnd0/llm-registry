import { flattenedModels, variantIds } from "@/lib/registry-data";
import { getBenchmarkIdsForDomain, CapabilityDomain } from "./domains";
import { benchmarks } from "@/data/benchmarks";

export interface FrontierDataPoint {
  modelId: string;
  modelName: string;
  provider: string;
  releaseDate: string;
  score: number;
  isOpenSource: boolean;
  isVariant: boolean;
  parentModelId?: string;
}

export interface FrontierChartData {
  benchmarkId: string;
  benchmarkName: string;
  points: FrontierDataPoint[];
  topScore: number;
  topModelId: string;
}

export interface GetFrontierDataOptions {
  includeVariants?: boolean;
  minScore?: number;
  maxPoints?: number;
}

export function getFrontierData(
  benchmarkId: string,
  options: GetFrontierDataOptions = {}
): FrontierChartData | null {
  const { includeVariants = false, minScore = 0, maxPoints = 100 } = options;

  const allModels = flattenedModels;
  const points: FrontierDataPoint[] = [];

  for (const model of allModels) {
    const scoreEntry = model.scores[benchmarkId];
    if (!scoreEntry || scoreEntry.score === null || scoreEntry.score === undefined) {
      continue;
    }

    const score = scoreEntry.score;
    if (score < minScore) continue;

    const isVariant = variantIds.has(model.id);
    
    if (isVariant && !includeVariants) continue;

    points.push({
      modelId: model.id,
      modelName: model.name,
      provider: model.provider,
      releaseDate: model.releaseDate,
      score,
      isOpenSource: model.isOpenSource,
      isVariant,
    });
  }

  if (points.length === 0) {
    return null;
  }

  points.sort((a, b) => new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime());

  const limitedPoints = points.slice(-maxPoints);
  
  const benchmark = benchmarks.find((b) => b.id === benchmarkId);
  const benchmarkName = benchmark?.name ?? benchmarkId;
  const higherIsBetter = benchmark?.higherIsBetter ?? true;
  
  const sortedByScore = [...limitedPoints].sort((a, b) => 
    higherIsBetter ? b.score - a.score : a.score - b.score
  );
  const topScore = sortedByScore[0]?.score ?? 0;
  const topModelId = sortedByScore[0]?.modelId ?? "";

  return {
    benchmarkId,
    benchmarkName,
    points: limitedPoints,
    topScore,
    topModelId,
  };
}

export function getFrontierDataForDomain(
  domainId: CapabilityDomain,
  options: GetFrontierDataOptions = {}
): Map<string, FrontierChartData> {
  const benchmarkIds = getBenchmarkIdsForDomain(domainId);
  const results = new Map<string, FrontierChartData>();

  for (const benchmarkId of benchmarkIds) {
    const data = getFrontierData(benchmarkId, options);
    if (data) {
      results.set(benchmarkId, data);
    }
  }

  return results;
}
