import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env";
import { exploreDestinations } from "@/lib/serpapi/explore";
import { searchFlights } from "@/lib/serpapi/flights";
import { searchHotels } from "@/lib/serpapi/hotels";
import { searchPlaces } from "@/lib/serpapi/maps";
import { searchDestinationImages } from "@/lib/serpapi/images";
import { buildItineraryMarkdown } from "@/lib/itinerary/markdown";
import type {
  CachedResult,
  DestinationIdea,
  FlightOffer,
  HotelOffer,
  ImageResult,
  PlaceResult,
} from "@/types/travel";
import type {
  ItineraryCostItem,
  ItineraryStructuredData,
} from "@/types/chat";

// ---------------------------------------------------------------------------
// OpenAI-compatible tool schemas sent to OpenRouter
// ---------------------------------------------------------------------------
export const TOOL_DEFINITIONS = [
  {
    type: "function",
    function: {
      name: "explore_destinations",
      description:
        "Get live destination ideas with real flight prices from an origin airport (Google Travel Explore). Use for inspiration when the user hasn't picked a destination.",
      parameters: {
        type: "object",
        properties: {
          origin: { type: "string", description: "Origin IATA airport code, e.g. BOM" },
          travel_duration: {
            type: "string",
            enum: ["weekend", "one_week", "two_weeks"],
            description: "Approximate trip length",
          },
          outbound_date: { type: "string", description: "Optional YYYY-MM-DD" },
          return_date: { type: "string", description: "Optional YYYY-MM-DD" },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_flights",
      description:
        "Search live flights (Google Flights). Returns real prices in the user's currency with offer ids.",
      parameters: {
        type: "object",
        properties: {
          origin: { type: "string", description: "Origin IATA code, e.g. BOM" },
          destination: { type: "string", description: "Destination IATA code, e.g. GOI" },
          outbound_date: { type: "string", description: "YYYY-MM-DD" },
          return_date: { type: "string", description: "YYYY-MM-DD for round trips; omit for one-way" },
          adults: { type: "integer", minimum: 1, maximum: 9 },
        },
        required: ["origin", "destination", "outbound_date"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_hotels",
      description:
        "Search live hotels (Google Hotels) with real nightly and total prices, ratings and offer ids.",
      parameters: {
        type: "object",
        properties: {
          location: { type: "string", description: "City or area, e.g. 'North Goa, India'" },
          check_in_date: { type: "string", description: "YYYY-MM-DD" },
          check_out_date: { type: "string", description: "YYYY-MM-DD" },
          adults: { type: "integer", minimum: 1, maximum: 9 },
          max_price_per_night: { type: "number", description: "Optional max nightly price" },
          min_rating: { type: "number", description: "Optional minimum rating, e.g. 4" },
        },
        required: ["location", "check_in_date", "check_out_date"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_places",
      description:
        "Find real attractions or restaurants at a destination (Google Maps) with ratings and addresses.",
      parameters: {
        type: "object",
        properties: {
          destination: { type: "string", description: "City/area, e.g. 'Panaji, Goa'" },
          kind: { type: "string", enum: ["attractions", "restaurants"] },
          keyword: { type: "string", description: "Optional extra keyword, e.g. 'seafood' or 'beaches'" },
          limit: { type: "integer", minimum: 1, maximum: 10 },
        },
        required: ["destination", "kind"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_destination_images",
      description:
        "Fetch real photos of a destination (Google Images). Photos are shown to the user automatically.",
      parameters: {
        type: "object",
        properties: {
          destination: { type: "string" },
          limit: { type: "integer", minimum: 1, maximum: 6 },
        },
        required: ["destination"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "save_itinerary",
      description:
        "Save the final day-by-day itinerary so the user can download it as a PDF. Call once, after writing the plan.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string" },
          destination: { type: "string" },
          origin: { type: "string" },
          start_date: { type: "string", description: "YYYY-MM-DD" },
          end_date: { type: "string", description: "YYYY-MM-DD" },
          travellers: { type: "integer", minimum: 1 },
          budget_amount: { type: "number" },
          summary: { type: "string", description: "2-3 sentence overview" },
          days: {
            type: "array",
            items: {
              type: "object",
              properties: {
                day: { type: "integer" },
                date: { type: "string" },
                title: { type: "string" },
                morning: { type: "string" },
                afternoon: { type: "string" },
                evening: { type: "string" },
                estimated_cost: { type: "number" },
                notes: { type: "string" },
              },
              required: ["day", "title"],
            },
          },
          cost_breakdown: {
            type: "array",
            items: {
              type: "object",
              properties: {
                category: { type: "string", description: "Flights, Hotel, Food, Local transport, Activities..." },
                description: { type: "string" },
                amount: { type: "number" },
                basis: { type: "string", enum: ["live_quote", "estimate"] },
                offer_id: { type: "string", description: "Required for live_quote: id of the flight/hotel offer" },
              },
              required: ["category", "description", "amount", "basis"],
            },
          },
          booking_guidance: { type: "array", items: { type: "string" } },
        },
        required: ["title", "destination", "days", "cost_breakdown"],
      },
    },
  },
] as const;

export const TOOL_LABELS: Record<string, string> = {
  explore_destinations: "Discovering destinations",
  search_flights: "Searching live flights",
  search_hotels: "Searching live hotels",
  search_places: "Finding places",
  search_destination_images: "Fetching destination photos",
  save_itinerary: "Saving itinerary",
};

// ---------------------------------------------------------------------------
// Per-request context collecting every piece of verified live data
// ---------------------------------------------------------------------------
export interface TurnContext {
  userId: string;
  chatId: string;
  supabase: SupabaseClient;
  flights: Map<string, FlightOffer>;
  hotels: Map<string, HotelOffer>;
  places: Map<string, PlaceResult>;
  destinations: Map<string, DestinationIdea>;
  images: ImageResult[];
  warnings: string[];
  stale: boolean;
  itinerary?: { id: string; title: string };
}

export function createTurnContext(
  userId: string,
  chatId: string,
  supabase: SupabaseClient
): TurnContext {
  return {
    userId,
    chatId,
    supabase,
    flights: new Map(),
    hotels: new Map(),
    places: new Map(),
    destinations: new Map(),
    images: [],
    warnings: [],
    stale: false,
  };
}

export interface ToolExecutionResult {
  ok: boolean;
  summary: string; // short human-readable status for the UI
  content: string; // JSON string returned to the model
}

// ---------------------------------------------------------------------------
// Argument validation
// ---------------------------------------------------------------------------
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const iata = z
  .string()
  .trim()
  .transform((v) => v.toUpperCase())
  .refine((v) => /^[A-Z]{3}$/.test(v), "Use a 3-letter IATA airport code");

const schemas = {
  explore_destinations: z.object({
    origin: iata.optional(),
    travel_duration: z.enum(["weekend", "one_week", "two_weeks"]).optional(),
    outbound_date: isoDate.optional(),
    return_date: isoDate.optional(),
  }),
  search_flights: z.object({
    origin: iata,
    destination: iata,
    outbound_date: isoDate,
    return_date: isoDate.optional(),
    adults: z.coerce.number().int().min(1).max(9).optional(),
  }),
  search_hotels: z.object({
    location: z.string().trim().min(2).max(120),
    check_in_date: isoDate,
    check_out_date: isoDate,
    adults: z.coerce.number().int().min(1).max(9).optional(),
    max_price_per_night: z.coerce.number().positive().optional(),
    min_rating: z.coerce.number().min(1).max(5).optional(),
  }),
  search_places: z.object({
    destination: z.string().trim().min(2).max(120),
    kind: z.enum(["attractions", "restaurants"]),
    keyword: z.string().trim().max(60).optional(),
    limit: z.coerce.number().int().min(1).max(10).optional(),
  }),
  search_destination_images: z.object({
    destination: z.string().trim().min(2).max(120),
    limit: z.coerce.number().int().min(1).max(6).optional(),
  }),
  save_itinerary: z.object({
    title: z.string().trim().min(2).max(140),
    destination: z.string().trim().min(2).max(120),
    origin: z.string().trim().max(60).optional(),
    start_date: isoDate.optional(),
    end_date: isoDate.optional(),
    travellers: z.coerce.number().int().min(1).max(50).optional(),
    budget_amount: z.coerce.number().nonnegative().optional(),
    summary: z.string().trim().max(1200).optional(),
    days: z
      .array(
        z.object({
          day: z.coerce.number().int().min(1).max(60),
          date: z.string().trim().max(20).optional(),
          title: z.string().trim().min(1).max(160),
          morning: z.string().trim().max(1200).optional(),
          afternoon: z.string().trim().max(1200).optional(),
          evening: z.string().trim().max(1200).optional(),
          estimated_cost: z.coerce.number().nonnegative().optional(),
          notes: z.string().trim().max(800).optional(),
        })
      )
      .min(1)
      .max(60),
    cost_breakdown: z
      .array(
        z.object({
          category: z.string().trim().min(1).max(60),
          description: z.string().trim().max(240).default(""),
          amount: z.coerce.number().nonnegative(),
          basis: z.enum(["live_quote", "estimate"]),
          offer_id: z.string().trim().max(120).optional(),
        })
      )
      .max(40),
    booking_guidance: z.array(z.string().trim().max(600)).max(20).optional(),
  }),
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function assertFutureDate(date: string, label: string): string | null {
  if (date < todayIso()) {
    return `${label} ${date} is in the past. Today is ${todayIso()}. Ask the user for future dates.`;
  }
  return null;
}

function failure(message: string, summary?: string): ToolExecutionResult {
  return {
    ok: false,
    summary: summary ?? message,
    content: JSON.stringify({
      ok: false,
      error: message,
      instruction:
        "Live data is unavailable for this request. Tell the user clearly. Do NOT invent replacement prices, hotels, flights or places.",
    }),
  };
}

function trackCache<T>(ctx: TurnContext, result: CachedResult<T>, label: string) {
  if (result.ok && result.meta.isStale) {
    ctx.stale = true;
    ctx.warnings.push(
      `${label}: showing last cached results from ${new Date(result.meta.fetchedAt).toLocaleString("en-IN")} because the live search failed.`
    );
  }
}

// ---------------------------------------------------------------------------
// Executors
// ---------------------------------------------------------------------------
export async function executeTool(
  name: string,
  rawArgs: string,
  ctx: TurnContext
): Promise<ToolExecutionResult> {
  let parsedJson: unknown = {};
  try {
    parsedJson = rawArgs && rawArgs.trim() ? JSON.parse(rawArgs) : {};
  } catch {
    return failure("Tool arguments were not valid JSON.", "Invalid tool arguments");
  }

  const env = getServerEnv();
  const currency = env.DEFAULT_CURRENCY;

  try {
    switch (name) {
      case "explore_destinations": {
        const args = schemas.explore_destinations.safeParse(parsedJson);
        if (!args.success) return failure(args.error.issues[0]?.message ?? "Invalid arguments");
        const durationMap = { weekend: 1, one_week: 2, two_weeks: 3 } as const;
        const res = await exploreDestinations({
          origin: args.data.origin ?? env.DEFAULT_ORIGIN_IATA,
          currency,
          travelDuration: args.data.travel_duration
            ? durationMap[args.data.travel_duration]
            : 2,
          outboundDate: args.data.outbound_date,
          returnDate: args.data.return_date,
        });
        if (!res.ok) return failure(res.error, "Destination search unavailable");
        trackCache(ctx, res, "Destinations");
        const top = res.data.slice(0, 8);
        top.forEach((d) => ctx.destinations.set(d.id, d));
        return {
          ok: true,
          summary: `Found ${top.length} destinations`,
          content: JSON.stringify({
            ok: true,
            fetched_at: res.meta.fetchedAt,
            is_stale: res.meta.isStale,
            currency,
            results: top.map((d) => ({
              id: d.id,
              name: d.name,
              country: d.country,
              airport_code: d.airportCode,
              flight_price: d.flightPrice,
              hotel_price_per_night: d.hotelPrice,
              dates: d.startDate ? `${d.startDate} to ${d.endDate ?? "?"}` : undefined,
            })),
          }),
        };
      }

      case "search_flights": {
        const args = schemas.search_flights.safeParse(parsedJson);
        if (!args.success) return failure(args.error.issues[0]?.message ?? "Invalid arguments");
        const pastErr =
          assertFutureDate(args.data.outbound_date, "Outbound date") ??
          (args.data.return_date ? assertFutureDate(args.data.return_date, "Return date") : null);
        if (pastErr) return failure(pastErr, "Dates are in the past");

        const res = await searchFlights({
          origin: args.data.origin,
          destination: args.data.destination,
          outboundDate: args.data.outbound_date,
          returnDate: args.data.return_date,
          adults: args.data.adults ?? 1,
          currency,
        });
        if (!res.ok) return failure(res.error, "Flight search unavailable");
        trackCache(ctx, res, "Flights");
        const top = res.data.slice(0, 6);
        top.forEach((f) => ctx.flights.set(f.id, f));
        if (top.length === 0) {
          return failure(
            `No flights found from ${args.data.origin} to ${args.data.destination} on ${args.data.outbound_date}.`,
            "No flights found"
          );
        }
        return {
          ok: true,
          summary: `Found ${top.length} flights from ₹${Math.round(top[0].price).toLocaleString("en-IN")}`,
          content: JSON.stringify({
            ok: true,
            fetched_at: res.meta.fetchedAt,
            is_stale: res.meta.isStale,
            currency,
            note: "Prices are totals for all adults searched.",
            results: top.map((f) => ({
              offer_id: f.id,
              airline: f.airline,
              flight_number: f.flightNumber,
              route: `${f.origin}->${f.destination}`,
              departure: f.departureTime,
              arrival: f.arrivalTime,
              duration_minutes: f.durationMinutes,
              stops: f.stops,
              price: f.price,
              trip_type: f.tripType,
              source: f.bookingSource,
            })),
          }),
        };
      }

      case "search_hotels": {
        const args = schemas.search_hotels.safeParse(parsedJson);
        if (!args.success) return failure(args.error.issues[0]?.message ?? "Invalid arguments");
        const pastErr = assertFutureDate(args.data.check_in_date, "Check-in date");
        if (pastErr) return failure(pastErr, "Dates are in the past");
        if (args.data.check_out_date <= args.data.check_in_date) {
          return failure("Check-out date must be after check-in date.", "Invalid dates");
        }

        const res = await searchHotels({
          query: args.data.location,
          checkInDate: args.data.check_in_date,
          checkOutDate: args.data.check_out_date,
          adults: args.data.adults ?? 2,
          currency,
          maxPrice: args.data.max_price_per_night,
          minRating: args.data.min_rating,
        });
        if (!res.ok) return failure(res.error, "Hotel search unavailable");
        trackCache(ctx, res, "Hotels");
        const top = res.data.slice(0, 6);
        top.forEach((h) => ctx.hotels.set(h.id, h));
        if (top.length === 0) {
          return failure(`No hotels found in ${args.data.location} for those dates.`, "No hotels found");
        }
        return {
          ok: true,
          summary: `Found ${top.length} hotels`,
          content: JSON.stringify({
            ok: true,
            fetched_at: res.meta.fetchedAt,
            is_stale: res.meta.isStale,
            currency,
            results: top.map((h) => ({
              offer_id: h.id,
              name: h.name,
              area: h.location,
              rating: h.rating,
              reviews: h.reviews,
              hotel_class: h.hotelClass,
              price_per_night: h.pricePerNight,
              total_price_for_stay: h.totalPrice,
              amenities: h.amenities.slice(0, 4),
              source: h.bookingSource,
            })),
          }),
        };
      }

      case "search_places": {
        const args = schemas.search_places.safeParse(parsedJson);
        if (!args.success) return failure(args.error.issues[0]?.message ?? "Invalid arguments");
        const base = args.data.kind === "restaurants" ? "best restaurants" : "top attractions";
        const query = `${args.data.keyword ? `${args.data.keyword} ` : ""}${base} in ${args.data.destination}`;
        const res = await searchPlaces({ query, limit: args.data.limit ?? 6 });
        if (!res.ok) return failure(res.error, "Places search unavailable");
        trackCache(ctx, res, "Places");
        res.data.forEach((p) => ctx.places.set(p.id, p));
        return {
          ok: true,
          summary: `Found ${res.data.length} ${args.data.kind}`,
          content: JSON.stringify({
            ok: true,
            fetched_at: res.meta.fetchedAt,
            kind: args.data.kind,
            results: res.data.map((p) => ({
              name: p.name,
              category: p.category,
              rating: p.rating,
              reviews: p.reviews,
              price_level: p.priceLevel,
              address: p.address,
            })),
          }),
        };
      }

      case "search_destination_images": {
        const args = schemas.search_destination_images.safeParse(parsedJson);
        if (!args.success) return failure(args.error.issues[0]?.message ?? "Invalid arguments");
        const res = await searchDestinationImages({
          query: `${args.data.destination} travel landmarks`,
          limit: args.data.limit ?? 4,
        });
        if (!res.ok) return failure(res.error, "Photos unavailable");
        const existing = new Set(ctx.images.map((i) => i.imageUrl));
        res.data.forEach((img) => {
          if (!existing.has(img.imageUrl)) ctx.images.push(img);
        });
        return {
          ok: true,
          summary: `Found ${res.data.length} photos`,
          content: JSON.stringify({
            ok: true,
            count: res.data.length,
            note: "Photos are displayed to the user automatically. Do not include image URLs in your reply.",
          }),
        };
      }

      case "save_itinerary": {
        const args = schemas.save_itinerary.safeParse(parsedJson);
        if (!args.success) {
          return failure(
            `Itinerary could not be saved: ${args.error.issues[0]?.path.join(".")} ${args.error.issues[0]?.message}`,
            "Itinerary invalid"
          );
        }
        return await saveItinerary(args.data, ctx, currency);
      }

      default:
        return failure(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Tool execution failed";
    return failure(message, "Tool failed");
  }
}

// ---------------------------------------------------------------------------
// Itinerary persistence: live_quote lines are re-verified against real offers
// ---------------------------------------------------------------------------
function nightsBetween(a: string, b: string): number {
  const diff = (new Date(b).getTime() - new Date(a).getTime()) / 86400000;
  return Number.isFinite(diff) && diff > 0 ? Math.round(diff) : 1;
}

async function saveItinerary(
  data: z.infer<typeof schemas.save_itinerary>,
  ctx: TurnContext,
  currency: string
): Promise<ToolExecutionResult> {
  const usedFlights = new Map<string, FlightOffer>();
  const usedHotels = new Map<string, HotelOffer>();
  const corrections: string[] = [];

  const costBreakdown: ItineraryCostItem[] = data.cost_breakdown.map((item) => {
    if (item.basis === "live_quote") {
      const flight = item.offer_id ? ctx.flights.get(item.offer_id) : undefined;
      const hotel = item.offer_id ? ctx.hotels.get(item.offer_id) : undefined;

      if (flight) {
        usedFlights.set(flight.id, flight);
        return {
          ...item,
          amount: flight.price,
          source: flight.bookingSource,
          checked_at: flight.priceCheckedAt,
          booking_url: flight.bookingUrl,
        };
      }
      if (hotel) {
        usedHotels.set(hotel.id, hotel);
        const total =
          hotel.totalPrice ??
          (hotel.pricePerNight
            ? hotel.pricePerNight * nightsBetween(hotel.checkInDate, hotel.checkOutDate)
            : item.amount);
        return {
          ...item,
          amount: total,
          source: hotel.bookingSource,
          checked_at: hotel.priceCheckedAt,
          booking_url: hotel.bookingUrl,
        };
      }
      corrections.push(item.description || item.category);
      return {
        ...item,
        basis: "estimate" as const,
        description: `${item.description} (unverified — no matching live offer)`,
      };
    }
    return { ...item, offer_id: undefined };
  });

  const estimatedTotal = Math.round(
    costBreakdown.reduce((sum, item) => sum + (Number.isFinite(item.amount) ? item.amount : 0), 0)
  );

  const structured: ItineraryStructuredData = {
    summary: data.summary,
    days: data.days.sort((a, b) => a.day - b.day),
    cost_breakdown: costBreakdown,
    estimated_total: estimatedTotal,
    booking_guidance: data.booking_guidance ?? [],
    flights: Array.from(usedFlights.values()),
    hotels: Array.from(usedHotels.values()),
    places: Array.from(ctx.places.values()).slice(0, 16),
    images: ctx.images.slice(0, 6),
    generated_at: new Date().toISOString(),
  };

  const markdown = buildItineraryMarkdown({
    title: data.title,
    destination: data.destination,
    origin: data.origin,
    startDate: data.start_date,
    endDate: data.end_date,
    travellers: data.travellers,
    budget: data.budget_amount,
    currency,
    data: structured,
  });

  const { data: row, error } = await ctx.supabase
    .from("itineraries")
    .insert({
      user_id: ctx.userId,
      chat_id: ctx.chatId,
      title: data.title,
      destination: data.destination,
      origin: data.origin ?? null,
      start_date: data.start_date ?? null,
      end_date: data.end_date ?? null,
      travellers: data.travellers ?? null,
      budget_amount: data.budget_amount ?? null,
      currency,
      markdown_content: markdown,
      structured_data: structured,
    })
    .select("id, title")
    .single();

  if (error || !row) {
    return failure(`Could not save itinerary: ${error?.message ?? "unknown error"}`, "Save failed");
  }

  ctx.itinerary = { id: row.id, title: row.title };

  return {
    ok: true,
    summary: "Itinerary saved — PDF ready",
    content: JSON.stringify({
      ok: true,
      itinerary_id: row.id,
      estimated_total: estimatedTotal,
      unverified_lines: corrections,
      note:
        corrections.length > 0
          ? "Some live_quote lines had no matching offer_id and were marked as unverified estimates. Mention this briefly."
          : "Saved. Tell the user they can download the PDF using the button below the message. Do not repeat the itinerary.",
    }),
  };
}
