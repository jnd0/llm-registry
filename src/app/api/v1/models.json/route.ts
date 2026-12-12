import { apiAttribution, jsonWithCache } from "@/lib/api";
import { models } from "@/lib/registry-data";
export const dynamic = "force-static";
export function GET() {
  const catalog = models.map(
    ({
      id,
      name,
      provider,
      family,
      tier,
      status,
      releaseDate,
      trainingCutoff,
      capabilities,
      isOpenSource,
      specs,
      apiSupport,
    }) => ({
      id,
      name,
      provider,
      family,
      tier,
      status,
      releaseDate,
      trainingCutoff,
      capabilities,
      isOpenSource,
      specs,
      apiSupport,
    }),
  );
  return jsonWithCache(null, {
    total: catalog.length,
    offset: 0,
    limit: catalog.length,
    models: catalog,
    attribution: apiAttribution,
  });
}
