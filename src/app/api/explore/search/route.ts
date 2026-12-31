import { NextResponse, type NextRequest } from "next/server";
import { getServerEnv } from "@/lib/env";
import { checkIpRateLimit } from "@/lib/rate-limit/ipLimit";
import {
  exploreSearchQuerySchema,
  resolveLocationInput,
} from "@/lib/validation/explore";
import { exploreDestinations } from "@/lib/serpapi/explore";
import { searchHotels } from "@/lib/serpapi/hotels";
import { searchFlights } from "@/lib/serpapi/flights";
import { searchPlaces } from "@/lib/serpapi/maps";
import { buildEstimatedPackages } from "@/lib/serpapi/packages";
import { generateGroundedPackageHighlights } from "@/lib/openrouter/packageOutline";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function futureIsoDate(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

function addDaysIso(baseIso: string, days: number): string {
  const d = new Date(`${baseIso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
};

export async function GET(request: NextRequest) {
  const ipCheck = checkIpRateLimit(request, 25, 60_000);
  if (!ipCheck.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Too many searches right now. Please wait ${ipCheck.retryAfterSeconds}s and try again.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(ipCheck.retryAfterSeconds) },
      }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawObj: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    if (value.trim() !== "") rawObj[key] = value.trim();
  });

  const parsed = exploreSearchQuerySchema.safeParse(rawObj);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid search filters.",
      },
      { status: 400 }
    );
  }

  const env = getServerEnv();
  const q = parsed.data;
  const currency = env.DEFAULT_CURRENCY;
  const today = new Date().toISOString().slice(0, 10);

  const startDate = q.startDate ?? futureIsoDate(21);
  const endDate = q.endDate ?? addDaysIso(startDate, 3);

  if (startDate < today) {
    return NextResponse.json(
      { ok: false, error: "Start date must be today or in the future." },
      { status: 400 }
    );
  }
  if (q.endDate && q.endDate <= startDate && q.tab !== "flights") {
    return NextResponse.json(
      { ok: false, error: "End date must be after the start date." },
      { status: 400 }
    );
  }

  const originResolved = resolveLocationInput(
    q.origin || env.DEFAULT_ORIGIN_IATA
  );
  const originIata = originResolved.iata ?? env.DEFAULT_ORIGIN_IATA;

  // 1. DESTINATIONS
  if (q.tab === "destinations") {
    const durationParam =
      q.tripType === "weekend" ? 1 : q.tripType === "extended" ? 3 : 2;

    const res = await exploreDestinations({
      origin: originIata,
      currency,
      travelDuration: durationParam,
      outboundDate: q.startDate,
      returnDate: q.endDate,
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: res.error, code: res.code },
        { status: res.code === "QUOTA_EXCEEDED" ? 429 : 502 }
      );
    }

    const keyword = q.destination?.toLowerCase().trim();
    const filtered = keyword
      ? res.data.filter(
          (d) =>
            d.name.toLowerCase().includes(keyword) ||
            (d.country?.toLowerCase().includes(keyword) ?? false) ||
            (d.airportCode?.toLowerCase() === keyword)
        )
      : res.data;

    return NextResponse.json(
      {
        ok: true,
        tab: "destinations",
        items: filtered,
        meta: res.meta,
      },
      { headers: CACHE_HEADERS }
    );
  }

  // Remaining tabs require a destination
  if (!q.destination) {
    return NextResponse.json(
      {
        ok: false,
        error: "Enter a destination city or airport code to search.",
      },
      { status: 400 }
    );
  }

  const destResolved = resolveLocationInput(q.destination);

  // 2. HOTELS
  if (q.tab === "hotels") {
    const res = await searchHotels({
      query: destResolved.cityLabel,
      checkInDate: startDate,
      checkOutDate: endDate,
      adults: q.adults,
      currency,
      maxPrice: q.maxPrice,
      minRating: q.minRating,
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: res.error, code: res.code },
        { status: res.code === "QUOTA_EXCEEDED" ? 429 : 502 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        tab: "hotels",
        items: res.data,
        meta: res.meta,
      },
      { headers: CACHE_HEADERS }
    );
  }

  // 3. FLIGHTS
  if (q.tab === "flights") {
    if (!destResolved.iata) {
      return NextResponse.json(
        {
          ok: false,
          error: `Please enter a 3-letter IATA airport code for "${q.destination}" (e.g. GOI, DEL, DXB, BKK, DPS).`,
        },
        { status: 400 }
      );
    }

    const isOneWay = q.tripType === "one_way";
    const returnDate = isOneWay ? undefined : endDate;

    if (returnDate && returnDate < startDate) {
      return NextResponse.json(
        { ok: false, error: "Return date cannot be before outbound date." },
        { status: 400 }
      );
    }

    const res = await searchFlights({
      origin: originIata,
      destination: destResolved.iata,
      outboundDate: startDate,
      returnDate,
      adults: q.adults,
      currency,
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: res.error, code: res.code },
        { status: res.code === "QUOTA_EXCEEDED" ? 429 : 502 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        tab: "flights",
        items: res.data,
        meta: res.meta,
      },
      { headers: CACHE_HEADERS }
    );
  }

  // 4. ESTIMATED PACKAGES (Live Flight + Live Hotel + Grounded AI Itinerary)
  if (!destResolved.iata) {
    return NextResponse.json(
      {
        ok: false,
        error: `Include an airport code for "${q.destination}" (for example "Shimla (IXC)" or "GOI") so we can pair live flights with hotels.`,
      },
      { status: 400 }
    );
  }

  const [flightRes, hotelRes, placesRes] = await Promise.all([
    searchFlights({
      origin: originIata,
      destination: destResolved.iata,
      outboundDate: startDate,
      returnDate: endDate,
      adults: q.adults,
      currency,
    }),
    searchHotels({
      query: destResolved.cityLabel,
      checkInDate: startDate,
      checkOutDate: endDate,
      adults: q.adults,
      currency,
      minRating: q.minRating,
    }),
    searchPlaces({
      query: `top attractions in ${destResolved.cityLabel}`,
      limit: 6,
    }),
  ]);

  if (!flightRes.ok) {
    return NextResponse.json(
      { ok: false, error: `Live flights unavailable: ${flightRes.error}` },
      { status: flightRes.code === "QUOTA_EXCEEDED" ? 429 : 502 }
    );
  }
  if (!hotelRes.ok) {
    return NextResponse.json(
      { ok: false, error: `Live hotels unavailable: ${hotelRes.error}` },
      { status: hotelRes.code === "QUOTA_EXCEEDED" ? 429 : 502 }
    );
  }

  const nights = Math.max(
    1,
    Math.round(
      (new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000
    )
  );

  const itineraryHighlights = await generateGroundedPackageHighlights({
    destination: destResolved.cityLabel,
    nights,
    places: placesRes.ok ? placesRes.data : [],
  });

  const packages = buildEstimatedPackages({
    origin: originIata,
    destination: destResolved.cityLabel,
    airportCode: destResolved.iata,
    currency,
    flights: flightRes.data.slice(0, 5),
    hotels: hotelRes.data.slice(0, 5),
    itineraryHighlights,
    maxPackages: 6,
  });

  const isStale = flightRes.meta.isStale || hotelRes.meta.isStale;
  const staleReason =
    flightRes.meta.staleReason ?? hotelRes.meta.staleReason;

  return NextResponse.json(
    {
      ok: true,
      tab: "packages",
      items: packages,
      meta: {
        source: "serpapi",
        fetchedAt:
          flightRes.meta.fetchedAt <= hotelRes.meta.fetchedAt
            ? flightRes.meta.fetchedAt
            : hotelRes.meta.fetchedAt,
        expiresAt: flightRes.meta.expiresAt,
        isStale,
        staleReason,
      },
    },
    { headers: CACHE_HEADERS }
  );
}
