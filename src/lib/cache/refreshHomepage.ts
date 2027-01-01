import { revalidateTag } from "next/cache";
import { getServerEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  CACHE_TTL_MS,
  HOMEPAGE_CACHE_TAG,
  getHomepageCacheKey,
} from "@/lib/cache/searchCache";
import { exploreDestinations } from "@/lib/serpapi/explore";
import { searchHotels } from "@/lib/serpapi/hotels";
import { searchFlights } from "@/lib/serpapi/flights";
import {
  buildEstimatedPackages,
  synthesizeExploreFlightOffer,
} from "@/lib/serpapi/packages";
import type {
  CachedResult,
  EstimatedPackage,
  HomepageFeaturedPayload,
  HotelOffer,
} from "@/types/travel";

function formatDateIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return next;
}

/**
 * Refreshes the daily cached homepage recommendations for the configured
 * origin/currency (default BOM / INR). Uses minimal SerpApi calls (~3-5/day)
 * and persists the payload into search_cache under engine='homepage_featured'.
 */
export async function refreshHomepageCache(
  forceRefresh = false
): Promise<CachedResult<HomepageFeaturedPayload>> {
  const env = getServerEnv();
  const admin = createSupabaseAdminClient();

  if (!admin) {
    return {
      ok: false,
      code: "MISSING_SERVICE_ROLE",
      error:
        "SUPABASE_SERVICE_ROLE_KEY is missing in .env.local. Add it from Supabase Dashboard → Project Settings → API Keys to populate the persistent daily cache.",
    };
  }

  const origin = env.DEFAULT_ORIGIN_IATA;
  const currency = env.DEFAULT_CURRENCY;
  const cacheKey = getHomepageCacheKey(origin, currency);
  const warnings: string[] = [];

  // 1. Check if already fresh (< 18h so a daily cron never skips due to
  //    ±1h jitter) unless forced
  if (!forceRefresh) {
    const { data: existing } = await admin
      .from("search_cache")
      .select("response_data, fetched_at, expires_at")
      .eq("cache_key", cacheKey)
      .maybeSingle();

    if (existing) {
      const fetchedMs = new Date(existing.fetched_at).getTime();
      const freshWindowMs = 18 * 60 * 60 * 1000;
      if (Number.isFinite(fetchedMs) && Date.now() - fetchedMs < freshWindowMs) {
        return {
          ok: true,
          data: existing.response_data as HomepageFeaturedPayload,
          meta: {
            source: "serpapi",
            fetchedAt: existing.fetched_at,
            expiresAt: existing.expires_at,
            isStale: false,
          },
        };
      }

      // Claim a 5-minute lease in DB so concurrent visitors never trigger
      // duplicate SerpApi refreshes at the same time.
      const leaseIso = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      const { data: leased } = await admin
        .from("search_cache")
        .update({ expires_at: leaseIso })
        .eq("cache_key", cacheKey)
        .lte("expires_at", new Date().toISOString())
        .select("cache_key")
        .maybeSingle();

      if (!leased && new Date(existing.expires_at).getTime() > Date.now()) {
        return {
          ok: true,
          data: existing.response_data as HomepageFeaturedPayload,
          meta: {
            source: "serpapi",
            fetchedAt: existing.fetched_at,
            expiresAt: existing.expires_at,
            isStale: false,
          },
        };
      }
    }
  }

  // 2. Discover real destinations from BOM in INR (1 SerpApi call)
  const exploreRes = await exploreDestinations({
    origin,
    currency,
    travelDuration: 2,
    forceRefresh,
  });

  if (!exploreRes.ok) {
    return {
      ok: false,
      code: exploreRes.code,
      quotaExceeded: exploreRes.quotaExceeded,
      error: exploreRes.error,
    };
  }

  if (exploreRes.meta.isStale && exploreRes.meta.staleReason) {
    warnings.push(exploreRes.meta.staleReason);
  }

  const destinations = exploreRes.data.slice(0, 6);
  const hotels: HotelOffer[] = [];
  const packages: EstimatedPackage[] = [];

  // Fallback upcoming dates (30 days out, 3 nights) if Explore item lacks dates
  const defaultCheckIn = formatDateIso(addDays(new Date(), 30));
  const defaultCheckOut = formatDateIso(addDays(new Date(), 33));

  // 3. Fetch real hotels & flights for the top 2 destinations IN PARALLEL
  //    (~4-5s total instead of ~18s sequentially, preventing Vercel timeouts)
  const topForEnrichment = destinations
    .filter((d) => Boolean(d.name))
    .slice(0, 2);

  await Promise.all(
    topForEnrichment.map(async (dest) => {
      const checkIn = dest.startDate ?? defaultCheckIn;
      const checkOut =
        dest.endDate &&
        new Date(dest.endDate).getTime() > new Date(checkIn).getTime()
          ? dest.endDate
          : defaultCheckOut;

      const [hotelRes, flightRes] = await Promise.all([
        searchHotels({
          query: dest.country ? `${dest.name}, ${dest.country}` : dest.name,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          adults: 2,
          currency,
          forceRefresh,
        }),
        dest.airportCode
          ? searchFlights({
              origin,
              destination: dest.airportCode,
              outboundDate: checkIn,
              returnDate: checkOut,
              adults: 1,
              currency,
              forceRefresh,
            })
          : Promise.resolve(null),
      ]);

      if (!hotelRes.ok) {
        warnings.push(`Hotels for ${dest.name} unavailable (${hotelRes.error}).`);
        return;
      }

      if (hotelRes.meta.isStale && hotelRes.meta.staleReason) {
        warnings.push(hotelRes.meta.staleReason);
      }

      const pickedHotels = hotelRes.data.slice(0, 3);
      hotels.push(...pickedHotels);

      let flightOffers = [] as EstimatedPackage["flight"][];
      if (flightRes && flightRes.ok) {
        flightOffers = flightRes.data.slice(0, 2);
      } else {
        const fallbackFlight = synthesizeExploreFlightOffer(dest, origin);
        if (fallbackFlight) {
          flightOffers = [fallbackFlight];
        }
        if (flightRes && !flightRes.ok) {
          warnings.push(
            `Live flights for ${dest.name} unavailable (${flightRes.error}).`
          );
        }
      }

      if (flightOffers.length > 0 && pickedHotels.length > 0) {
        const built = buildEstimatedPackages({
          origin,
          destination: dest.name,
          airportCode: dest.airportCode,
          currency,
          flights: flightOffers,
          hotels: pickedHotels,
          fallbackImageUrl: dest.imageUrl,
          maxPackages: 2,
        });
        packages.push(...built);
      }
    })
  );

  const nowIso = new Date().toISOString();
  const expiresIso = new Date(Date.now() + CACHE_TTL_MS.homepage).toISOString();

  const payload: HomepageFeaturedPayload = {
    origin,
    currency,
    generatedAt: nowIso,
    destinations,
    hotels: hotels.slice(0, 6),
    packages: packages.slice(0, 4),
    warnings: Array.from(new Set(warnings)),
  };

  const { error: upsertError } = await admin.from("search_cache").upsert(
    {
      cache_key: cacheKey,
      engine: "homepage_featured",
      query_params: { origin, currency },
      response_data: payload as unknown as Record<string, unknown>,
      fetched_at: nowIso,
      expires_at: expiresIso,
      last_error: null,
      last_error_at: null,
    },
    { onConflict: "cache_key" }
  );

  if (upsertError) {
    return {
      ok: false,
      code: "API_ERROR",
      error: `Failed to store homepage cache: ${upsertError.message}`,
    };
  }

  revalidateTag(HOMEPAGE_CACHE_TAG);

  return {
    ok: true,
    data: payload,
    meta: {
      source: "serpapi",
      fetchedAt: nowIso,
      expiresAt: expiresIso,
      isStale: false,
    },
  };
}
