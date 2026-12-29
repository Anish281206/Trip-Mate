import { getServerEnv } from "@/lib/env";
import { CACHE_TTL_MS, withSearchCache } from "@/lib/cache/searchCache";
import { extractNumericPrice, fetchSerpApi } from "./client";
import type { CachedResult, DestinationIdea } from "@/types/travel";

export interface ExploreDestinationsParams {
  origin?: string;
  currency?: string;
  travelDuration?: 1 | 2 | 3; // 1 = weekend, 2 = 1 week, 3 = 2 weeks
  outboundDate?: string;
  returnDate?: string;
  forceRefresh?: boolean;
}

function diffDays(start?: string, end?: string): number | undefined {
  if (!start || !end) return undefined;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) return undefined;
  return Math.round((e - s) / (1000 * 60 * 60 * 24));
}

export async function exploreDestinations(
  input: ExploreDestinationsParams = {}
): Promise<CachedResult<DestinationIdea[]>> {
  const env = getServerEnv();
  const origin = (input.origin ?? env.DEFAULT_ORIGIN_IATA).trim().toUpperCase();
  const currency = (input.currency ?? env.DEFAULT_CURRENCY).toUpperCase();

  const params: Record<string, string | number | undefined> = {
    departure_id: origin,
    currency,
    gl: env.DEFAULT_GL,
    hl: env.DEFAULT_HL,
    travel_duration: input.travelDuration ?? 2,
    outbound_date: input.outboundDate,
    return_date: input.returnDate,
  };

  return withSearchCache<DestinationIdea[]>({
    engine: "google_travel_explore",
    params,
    ttlMs: CACHE_TTL_MS.destinations,
    forceRefresh: input.forceRefresh,
    fetcher: async (fetchedAtIso) => {
      const payload = await fetchSerpApi("google_travel_explore", params);
      const searchMeta = (payload.search_metadata ?? {}) as Record<string, unknown>;
      const defaultUrl =
        typeof searchMeta.google_travel_explore_url === "string" &&
        searchMeta.google_travel_explore_url.startsWith("https://")
          ? searchMeta.google_travel_explore_url
          : `https://www.google.com/travel/explore?q=Flights+from+${encodeURIComponent(origin)}`;

      const rawDestinations = Array.isArray(payload.destinations)
        ? (payload.destinations as Array<Record<string, unknown>>)
        : [];

      const results: DestinationIdea[] = [];

      for (let i = 0; i < rawDestinations.length; i++) {
        const item = rawDestinations[i];
        const name = typeof item.name === "string" ? item.name.trim() : "";
        if (!name) continue;

        const airport = (item.destination_airport ?? {}) as Record<string, unknown>;
        const airportCode =
          typeof airport.code === "string" ? airport.code : undefined;

        const startDate =
          typeof item.start_date === "string" ? item.start_date : undefined;
        const endDate =
          typeof item.end_date === "string" ? item.end_date : undefined;

        const imageUrl =
          typeof item.thumbnail === "string" &&
          item.thumbnail.startsWith("https://")
            ? item.thumbnail
            : undefined;

        const rawLink =
          typeof item.link === "string" && item.link.startsWith("https://")
            ? item.link
            : typeof item.google_flights_url === "string" &&
                item.google_flights_url.startsWith("https://")
              ? item.google_flights_url
              : defaultUrl;

        results.push({
          id: `dest-${airportCode ?? i}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24)}`,
          name,
          country:
            typeof item.country === "string" ? item.country : undefined,
          airportCode,
          description:
            typeof item.country === "string"
              ? `Direct discovery from ${origin} to ${name}, ${item.country}`
              : `Flight discovery from ${origin} to ${name}`,
          flightPrice: extractNumericPrice(item.flight_price),
          hotelPrice: extractNumericPrice(item.hotel_price),
          currency,
          imageUrl,
          startDate,
          endDate,
          durationDays: diffDays(startDate, endDate),
          tripType:
            input.travelDuration === 1
              ? "Weekend"
              : input.travelDuration === 3
                ? "Extended"
                : "Week getaway",
          bookingSource: "Google Travel Explore",
          bookingUrl: rawLink,
          priceCheckedAt: fetchedAtIso,
        });
      }

      return results.slice(0, 12);
    },
  });
}
