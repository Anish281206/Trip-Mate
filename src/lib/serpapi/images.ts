import { getServerEnv } from "@/lib/env";
import { CACHE_TTL_MS, withSearchCache } from "@/lib/cache/searchCache";
import { fetchSerpApi } from "./client";
import type { CachedResult, ImageResult } from "@/types/travel";

export interface SearchImagesParams {
  query: string;
  limit?: number;
  forceRefresh?: boolean;
}

export async function searchDestinationImages(
  input: SearchImagesParams
): Promise<CachedResult<ImageResult[]>> {
  const env = getServerEnv();
  const query = input.query.trim();
  const limit = Math.max(1, Math.min(8, input.limit ?? 4));

  const params: Record<string, string | undefined> = {
    q: query,
    gl: env.DEFAULT_GL,
    hl: env.DEFAULT_HL,
    safe: "active",
  };

  return withSearchCache<ImageResult[]>({
    engine: "google_images",
    params,
    ttlMs: CACHE_TTL_MS.images,
    forceRefresh: input.forceRefresh,
    fetcher: async (fetchedAtIso) => {
      const payload = await fetchSerpApi("google_images", params);
      const rawImages = Array.isArray(payload.images_results)
        ? (payload.images_results as Array<Record<string, unknown>>)
        : [];

      const results: ImageResult[] = [];
      for (const item of rawImages) {
        if (results.length >= limit) break;

        const original =
          typeof item.original === "string" ? item.original : undefined;
        const thumbnail =
          typeof item.thumbnail === "string" ? item.thumbnail : undefined;
        const imageUrl =
          original?.startsWith("https://")
            ? original
            : thumbnail?.startsWith("https://")
              ? thumbnail
              : undefined;

        if (!imageUrl) continue;

        results.push({
          title:
            typeof item.title === "string" && item.title.trim()
              ? item.title.trim()
              : query,
          imageUrl,
          thumbnailUrl: thumbnail?.startsWith("https://")
            ? thumbnail
            : undefined,
          sourceName:
            typeof item.source === "string" ? item.source : undefined,
          sourceUrl:
            typeof item.link === "string" && item.link.startsWith("https://")
              ? item.link
              : undefined,
          width:
            typeof item.original_width === "number"
              ? item.original_width
              : undefined,
          height:
            typeof item.original_height === "number"
              ? item.original_height
              : undefined,
          fetchedAt: fetchedAtIso,
        });
      }

      return results;
    },
  });
}
