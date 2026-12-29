import { getServerEnv } from "@/lib/env";
import { CACHE_TTL_MS, withSearchCache } from "@/lib/cache/searchCache";
import { extractNumericPrice, fetchSerpApi } from "./client";
import type { CachedResult, HotelOffer } from "@/types/travel";

export interface SearchHotelsParams {
  query: string;
  checkInDate: string; // YYYY-MM-DD
  checkOutDate: string; // YYYY-MM-DD
  adults?: number;
  currency?: string;
  maxPrice?: number;
  minRating?: number; // e.g. 4.0 -> rating=8 (4.0*2 on SerpApi scale)
  forceRefresh?: boolean;
}

function safeHttpsUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  return raw.startsWith("https://") ? raw : undefined;
}

export async function searchHotels(
  input: SearchHotelsParams
): Promise<CachedResult<HotelOffer[]>> {
  const env = getServerEnv();
  const currency = (input.currency ?? env.DEFAULT_CURRENCY).toUpperCase();
  const adults = Math.max(1, Math.min(9, input.adults ?? 2));
  const query = input.query.trim();

  // Map 1-5 rating threshold loosely onto Google Hotels rating filter (7=3.5+, 8=4.0+, 9=4.5+)
  let ratingParam: number | undefined;
  if (input.minRating && input.minRating >= 4.5) ratingParam = 9;
  else if (input.minRating && input.minRating >= 4.0) ratingParam = 8;
  else if (input.minRating && input.minRating >= 3.5) ratingParam = 7;

  const params: Record<string, string | number | undefined> = {
    q: query,
    check_in_date: input.checkInDate,
    check_out_date: input.checkOutDate,
    adults,
    currency,
    max_price: input.maxPrice,
    rating: ratingParam,
    gl: env.DEFAULT_GL,
    hl: env.DEFAULT_HL,
  };

  return withSearchCache<HotelOffer[]>({
    engine: "google_hotels",
    params,
    ttlMs: CACHE_TTL_MS.hotels,
    forceRefresh: input.forceRefresh,
    fetcher: async (fetchedAtIso) => {
      const payload = await fetchSerpApi("google_hotels", params);
      const searchMeta = (payload.search_metadata ?? {}) as Record<string, unknown>;
      const fallbackHotelsUrl =
        safeHttpsUrl(searchMeta.google_hotels_url) ??
        `https://www.google.com/travel/hotels?q=${encodeURIComponent(query)}`;

      const properties = Array.isArray(payload.properties)
        ? (payload.properties as Array<Record<string, unknown>>)
        : [];

      const offers: HotelOffer[] = [];

      for (let i = 0; i < properties.length; i++) {
        const prop = properties[i];
        const name = typeof prop.name === "string" ? prop.name.trim() : "";
        if (!name) continue;

        const pricePerNight = extractNumericPrice(prop.rate_per_night);
        const totalPrice = extractNumericPrice(prop.total_rate);
        if (!pricePerNight && !totalPrice) continue;

        const images = Array.isArray(prop.images)
          ? (prop.images as Array<Record<string, unknown>>)
          : [];
        const imageUrl =
          safeHttpsUrl(images[0]?.original_image) ??
          safeHttpsUrl(images[0]?.thumbnail);

        const amenities = Array.isArray(prop.amenities)
          ? prop.amenities
              .filter((a): a is string => typeof a === "string")
              .slice(0, 6)
          : [];

        const rawLink = safeHttpsUrl(prop.link);
        const bookingSource =
          rawLink && rawLink.includes("google.com")
            ? "Google Hotels"
            : rawLink
              ? (() => {
                  try {
                    return new URL(rawLink).hostname.replace(/^www\./, "");
                  } catch {
                    return "Google Hotels";
                  }
                })()
              : "Google Hotels";

        offers.push({
          id: `ht-${i}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 28)}`,
          name,
          description:
            typeof prop.description === "string" ? prop.description : undefined,
          location:
            typeof prop.neighborhood === "string"
              ? prop.neighborhood
              : typeof prop.type === "string"
                ? prop.type
                : undefined,
          destination: query,
          rating:
            typeof prop.overall_rating === "number"
              ? prop.overall_rating
              : undefined,
          reviews:
            typeof prop.reviews === "number" ? prop.reviews : undefined,
          hotelClass:
            typeof prop.extracted_hotel_class === "number"
              ? prop.extracted_hotel_class
              : undefined,
          pricePerNight,
          totalPrice,
          currency,
          amenities,
          imageUrl,
          checkInDate: input.checkInDate,
          checkOutDate: input.checkOutDate,
          bookingSource,
          bookingUrl: rawLink ?? fallbackHotelsUrl,
          priceCheckedAt: fetchedAtIso,
        });
      }

      return offers.slice(0, 12);
    },
  });
}
