import type { ExploreTab } from "@/lib/validation/explore";
import type {
  DestinationIdea,
  EstimatedPackage,
  FlightOffer,
  HotelOffer,
} from "@/types/travel";

export interface ExploreFilters {
  maxPrice: number | null;
  minRating: number | null;
  durationBucket: "any" | "short" | "medium" | "long";
  tripType: "all" | "round_trip" | "one_way" | "nonstop" | "weekend" | "week" | "extended" | "luxury";
}

export const DEFAULT_EXPLORE_FILTERS: ExploreFilters = {
  maxPrice: null,
  minRating: null,
  durationBucket: "any",
  tripType: "all",
};

export interface BookingAction {
  label: string;
  url: string;
  provider: string;
}

export interface ComparableOffer {
  id: string;
  tab: ExploreTab;
  title: string;
  subtitle: string;
  imageUrl?: string;
  price?: number;
  priceSuffix?: string;
  currency: string;
  rating?: number;
  reviews?: number;
  durationLabel?: string;
  durationValue?: number; // days for trips, minutes for flights
  tripTypeLabel?: string;
  badges: string[];
  highlights: string[];
  isEstimatePackage?: boolean;
  source: string;
  checkedAt: string;
  bookingActions: BookingAction[];
  plannerPrompt: string;
}

function formatDurationMinutes(mins?: number): string | undefined {
  if (!mins || !Number.isFinite(mins)) return undefined;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function destinationToComparable(
  d: DestinationIdea,
  origin: string
): ComparableOffer {
  return {
    id: d.id,
    tab: "destinations",
    title: d.country ? `${d.name}, ${d.country}` : d.name,
    subtitle: d.airportCode ? `${origin} → ${d.airportCode}` : `From ${origin}`,
    imageUrl: d.imageUrl,
    price: d.flightPrice,
    priceSuffix: d.flightPrice ? `flights from ${origin}` : undefined,
    currency: d.currency,
    durationLabel: d.durationDays ? `${d.durationDays} days` : d.startDate,
    durationValue: d.durationDays,
    tripTypeLabel: d.tripType ?? "Getaway",
    badges: [d.tripType, d.airportCode].filter((x): x is string => Boolean(x)),
    highlights: [
      d.startDate && d.endDate ? `Dates: ${d.startDate} → ${d.endDate}` : "",
      d.hotelPrice ? `Typical hotels ~${d.currency} ${Math.round(d.hotelPrice).toLocaleString("en-IN")}/night` : "",
    ].filter(Boolean),
    source: d.bookingSource,
    checkedAt: d.priceCheckedAt,
    bookingActions: [
      {
        label: "View on Google Travel",
        url: d.bookingUrl,
        provider: d.bookingSource,
      },
    ],
    plannerPrompt: `Plan a trip from ${origin} to ${d.name}${
      d.startDate ? ` starting ${d.startDate}` : ""
    }`,
  };
}

export function hotelToComparable(h: HotelOffer): ComparableOffer {
  const nights = Math.max(
    1,
    Math.round(
      (new Date(h.checkOutDate).getTime() - new Date(h.checkInDate).getTime()) /
        86400000
    )
  );
  return {
    id: h.id,
    tab: "hotels",
    title: h.name,
    subtitle: [h.location, h.destination].filter(Boolean).join(" · "),
    imageUrl: h.imageUrl,
    price: h.pricePerNight ?? h.totalPrice,
    priceSuffix: h.pricePerNight ? "/ night" : `total (${nights}n)`,
    currency: h.currency,
    rating: h.rating,
    reviews: h.reviews,
    durationLabel: `${nights} night${nights > 1 ? "s" : ""} (${h.checkInDate} → ${h.checkOutDate})`,
    durationValue: nights,
    tripTypeLabel: h.hotelClass ? `${h.hotelClass}-star hotel` : "Hotel",
    badges: h.amenities.slice(0, 4),
    highlights: [
      h.totalPrice
        ? `Total stay (${nights}n): ${h.currency} ${Math.round(h.totalPrice).toLocaleString("en-IN")}`
        : "",
      h.hotelClass ? `${h.hotelClass}-star property` : "",
    ].filter(Boolean),
    source: h.bookingSource,
    checkedAt: h.priceCheckedAt,
    bookingActions: [
      {
        label: `Book on ${h.bookingSource}`,
        url: h.bookingUrl,
        provider: h.bookingSource,
      },
    ],
    plannerPrompt: `Plan an itinerary in ${h.destination} from ${h.checkInDate} to ${h.checkOutDate} staying near ${h.name}`,
  };
}

export function flightToComparable(f: FlightOffer): ComparableOffer {
  const stopsText =
    f.stops === 0 ? "Non-stop" : `${f.stops} stop${f.stops > 1 ? "s" : ""}`;
  return {
    id: f.id,
    tab: "flights",
    title: `${f.airline}${f.flightNumber ? ` · ${f.flightNumber}` : ""}`,
    subtitle: `${f.origin} → ${f.destination} · ${stopsText}`,
    imageUrl: f.airlineLogo,
    price: f.price,
    priceSuffix: f.tripType === "round_trip" ? "round trip" : "one-way",
    currency: f.currency,
    durationLabel: formatDurationMinutes(f.durationMinutes),
    durationValue: f.durationMinutes,
    tripTypeLabel: f.tripType === "round_trip" ? "Round trip" : "One-way",
    badges: [
      stopsText,
      f.tripType === "round_trip" ? "Round trip" : "One-way",
      formatDurationMinutes(f.durationMinutes),
    ].filter((x): x is string => Boolean(x)),
    highlights: [
      f.departureTime ? `Departs: ${f.departureTime}` : `Outbound: ${f.departureDate}`,
      f.arrivalTime ? `Arrives: ${f.arrivalTime}` : "",
      f.returnDate ? `Return: ${f.returnDate}` : "",
    ].filter(Boolean),
    source: f.bookingSource,
    checkedAt: f.priceCheckedAt,
    bookingActions: [
      {
        label: `Book via ${f.bookingSource}`,
        url: f.bookingUrl,
        provider: f.bookingSource,
      },
    ],
    plannerPrompt: `Plan a trip from ${f.origin} to ${f.destination} departing ${f.departureDate}${
      f.returnDate ? ` and returning ${f.returnDate}` : ""
    }`,
  };
}

export function packageToComparable(p: EstimatedPackage): ComparableOffer {
  return {
    id: p.id,
    tab: "packages",
    title: p.title,
    subtitle: `${p.origin} → ${p.flight.destination} · ${p.startDate} → ${p.endDate}`,
    imageUrl: p.imageUrl,
    price: p.estimatedTotal,
    priceSuffix: "estimated total",
    currency: p.currency,
    rating: p.hotel.rating,
    reviews: p.hotel.reviews,
    durationLabel: `${p.nights} night${p.nights > 1 ? "s" : ""}`,
    durationValue: p.nights,
    tripTypeLabel: p.nights <= 3 ? "Weekend" : p.nights >= 7 ? "Extended" : "Week getaway",
    badges: [
      `Flight: ${p.flight.airline}`,
      `Hotel: ${p.hotel.name}`,
    ],
    highlights: [
      `Flight (${p.flight.bookingSource}): ${p.currency} ${Math.round(p.flight.price).toLocaleString("en-IN")}`,
      `Hotel (${p.hotel.bookingSource}, ${p.nights}n): ${p.currency} ${Math.round(
        p.hotel.totalPrice ?? (p.hotel.pricePerNight ?? 0) * p.nights
      ).toLocaleString("en-IN")}`,
      ...(p.itineraryHighlights ?? []),
    ],
    isEstimatePackage: true,
    source: `${p.flight.bookingSource} + ${p.hotel.bookingSource}`,
    checkedAt: p.priceCheckedAt,
    bookingActions: [
      {
        label: "Book flight",
        url: p.flight.bookingUrl,
        provider: p.flight.bookingSource,
      },
      {
        label: "Book hotel",
        url: p.hotel.bookingUrl,
        provider: p.hotel.bookingSource,
      },
    ],
    plannerPrompt: `Build a detailed ${p.nights}-day itinerary from ${p.origin} to ${p.destination} (${p.startDate} to ${p.endDate})`,
  };
}
