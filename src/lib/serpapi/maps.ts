import { getServerEnv } from "@/lib/env";
import { CACHE_TTL_MS, withSearchCache } from "@/lib/cache/searchCache";
import { fetchSerpApi } from "./client";
import type { CachedResult, PlaceResult } from "@/types/travel";

export interface SearchPlacesParams {
  query: string;
  limit?: number;
  forceRefresh?: boolean;
}

export async function searchPlaces(
  input: SearchPlacesParams
): Promise<CachedResult<PlaceResult[]>> {
  const env = getServerEnv();
  const query = input.query.trim();
  const limit = Math.max(1, Math.min(10, input.limit ?? 6));

  const params: Record<string, string | undefined> = {
    q: query,
    type: "search",
    gl: env.DEFAULT_GL,
    hl: env.DEFAULT_HL,
  };

  return withSearchCache<PlaceResult[]>({
    engine: "google_maps",
    params,
    ttlMs: CACHE_TTL_MS.maps,
    forceRefresh: input.forceRefresh,
    fetcher: async (fetchedAtIso) => {
      const payload = await fetchSerpApi("google_maps", params);
      const localResults = Array.isArray(payload.local_results)
        ? (payload.local_results as Array<Record<string, unknown>>)
        : [];

      const results: PlaceResult[] = [];
      for (let i = 0; i < Math.min(localResults.length, limit); i++) {
        const item = localResults[i];
        const title = typeof item.title === "string" ? item.title.trim() : "";
        if (!title) continue;

        const address =
          typeof item.address === "string" ? item.address : undefined;
        const rawUrl =
          typeof item.link === "string" && item.link.startsWith("https://")
            ? item.link
            : typeof item.website === "string" &&
                item.website.startsWith("https://")
              ? item.website
              : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  `${title} ${address ?? query}`
                )}`;

        results.push({
          id: `place-${i}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24)}`,
          name: title,
          category: typeof item.type === "string" ? item.type : undefined,
          address,
          rating: typeof item.rating === "number" ? item.rating : undefined,
          reviews: typeof item.reviews === "number" ? item.reviews : undefined,
          priceLevel: typeof item.price === "string" ? item.price : undefined,
          openState:
            typeof item.open_state === "string" ? item.open_state : undefined,
          thumbnail:
            typeof item.thumbnail === "string" &&
            item.thumbnail.startsWith("https://")
              ? item.thumbnail
              : undefined,
          mapsUrl: rawUrl,
          source: "Google Maps",
          fetchedAt: fetchedAtIso,
        });
      }

      return results;
    },
  });
}
