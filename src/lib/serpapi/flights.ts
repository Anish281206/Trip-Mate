import { getServerEnv } from "@/lib/env";
import { CACHE_TTL_MS, withSearchCache } from "@/lib/cache/searchCache";
import { extractNumericPrice, fetchSerpApi } from "./client";
import type { CachedResult, FlightOffer } from "@/types/travel";

export interface SearchFlightsParams {
  origin: string;
  destination: string;
  outboundDate: string; // YYYY-MM-DD
  returnDate?: string; // YYYY-MM-DD
  adults?: number;
  currency?: string;
  forceRefresh?: boolean;
}

function buildGoogleFlightsLink(
  origin: string,
  destination: string,
  outboundDate: string,
  returnDate?: string
): string {
  const query = returnDate
    ? `Flights from ${origin} to ${destination} on ${outboundDate} returning ${returnDate}`
    : `One-way flights from ${origin} to ${destination} on ${outboundDate}`;
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(query)}`;
}

function normalizeFlightList(
  rawList: unknown,
  context: {
    origin: string;
    destination: string;
    outboundDate: string;
    returnDate?: string;
    currency: string;
    fallbackUrl: string;
    fetchedAt: string;
  }
): FlightOffer[] {
  if (!Array.isArray(rawList)) return [];

  const results: FlightOffer[] = [];

  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i] as Record<string, unknown>;
    const price = extractNumericPrice(item.price);
    if (!price) continue;

    const segments = Array.isArray(item.flights)
      ? (item.flights as Array<Record<string, unknown>>)
      : [];
    const firstLeg = segments[0];
    const lastLeg = segments[segments.length - 1];

    const airline =
      (typeof firstLeg?.airline === "string" && firstLeg.airline) ||
      (typeof item.airline === "string" && item.airline) ||
      "Multiple airlines";

    const airlineLogo =
      (typeof firstLeg?.airline_logo === "string" && firstLeg.airline_logo) ||
      (typeof item.airline_logo === "string" && item.airline_logo) ||
      undefined;

    const flightNumber =
      typeof firstLeg?.flight_number === "string"
        ? firstLeg.flight_number
        : undefined;

    const depAirport = (firstLeg?.departure_airport ?? {}) as Record<string, unknown>;
    const arrAirport = (lastLeg?.arrival_airport ?? {}) as Record<string, unknown>;

    const durationMinutes =
      typeof item.total_duration === "number"
        ? item.total_duration
        : typeof firstLeg?.duration === "number"
          ? firstLeg.duration
          : undefined;

    const layovers = Array.isArray(item.layovers) ? item.layovers : [];
    const stops = layovers.length > 0 ? layovers.length : Math.max(0, segments.length - 1);

    results.push({
      id: `fl-${context.origin}-${context.destination}-${context.outboundDate}-${i}-${Math.round(price)}`,
      airline,
      airlineLogo,
      flightNumber,
      origin:
        typeof depAirport.id === "string" ? depAirport.id : context.origin,
      destination:
        typeof arrAirport.id === "string" ? arrAirport.id : context.destination,
      departureTime:
        typeof depAirport.time === "string" ? depAirport.time : undefined,
      arrivalTime:
        typeof arrAirport.time === "string" ? arrAirport.time : undefined,
      durationMinutes,
      stops,
      price,
      currency: context.currency,
      tripType: context.returnDate ? "round_trip" : "one_way",
      departureDate: context.outboundDate,
      returnDate: context.returnDate,
      bookingSource: `Google Flights · ${airline}`,
      bookingUrl: context.fallbackUrl,
      priceCheckedAt: context.fetchedAt,
    });
  }

  return results;
}

export async function searchFlights(
  input: SearchFlightsParams
): Promise<CachedResult<FlightOffer[]>> {
  const env = getServerEnv();
  const origin = input.origin.trim().toUpperCase();
  const destination = input.destination.trim().toUpperCase();
  const currency = (input.currency ?? env.DEFAULT_CURRENCY).toUpperCase();
  const adults = Math.max(1, Math.min(9, input.adults ?? 1));
  const tripTypeParam = input.returnDate ? 1 : 2; // 1 = round trip, 2 = one way

  const params: Record<string, string | number | undefined> = {
    departure_id: origin,
    arrival_id: destination,
    outbound_date: input.outboundDate,
    return_date: input.returnDate,
    adults,
    currency,
    type: tripTypeParam,
    gl: env.DEFAULT_GL,
    hl: env.DEFAULT_HL,
  };

  return withSearchCache<FlightOffer[]>({
    engine: "google_flights",
    params,
    ttlMs: CACHE_TTL_MS.flights,
    forceRefresh: input.forceRefresh,
    fetcher: async (fetchedAtIso) => {
      const payload = await fetchSerpApi("google_flights", params);
      const searchMeta = (payload.search_metadata ?? {}) as Record<string, unknown>;
      const fallbackUrl =
        typeof searchMeta.google_flights_url === "string" &&
        searchMeta.google_flights_url.startsWith("https://")
          ? searchMeta.google_flights_url
          : buildGoogleFlightsLink(
              origin,
              destination,
              input.outboundDate,
              input.returnDate
            );

      const context = {
        origin,
        destination,
        outboundDate: input.outboundDate,
        returnDate: input.returnDate,
        currency,
        fallbackUrl,
        fetchedAt: fetchedAtIso,
      };

      const best = normalizeFlightList(payload.best_flights, context);
      const other = normalizeFlightList(payload.other_flights, context);

      return [...best, ...other]
        .sort((a, b) => a.price - b.price)
        .slice(0, 12);
    },
  });
}
