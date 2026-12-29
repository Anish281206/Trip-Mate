import type {
  DestinationIdea,
  EstimatedPackage,
  FlightOffer,
  HotelOffer,
} from "@/types/travel";

function calcNights(checkIn: string, checkOut: string): number {
  const start = new Date(checkIn).getTime();
  const end = new Date(checkOut).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return 1;
  }
  return Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
}

function oldestTimestamp(a: string, b: string): string {
  const ta = new Date(a).getTime();
  const tb = new Date(b).getTime();
  if (!Number.isFinite(ta)) return b;
  if (!Number.isFinite(tb)) return a;
  return ta <= tb ? a : b;
}

/**
 * Builds clearly-labeled estimated packages by pairing REAL live flight quotes
 * with REAL live hotel quotes. Never fabricates prices or availability.
 */
export function buildEstimatedPackages(options: {
  origin: string;
  destination: string;
  airportCode?: string;
  currency: string;
  flights: FlightOffer[];
  hotels: HotelOffer[];
  itineraryHighlights?: string[];
  fallbackImageUrl?: string;
  maxPackages?: number;
}): EstimatedPackage[] {
  const {
    origin,
    destination,
    airportCode,
    currency,
    flights,
    hotels,
    itineraryHighlights,
    fallbackImageUrl,
    maxPackages = 3,
  } = options;

  if (flights.length === 0 || hotels.length === 0) {
    return [];
  }

  const packages: EstimatedPackage[] = [];
  const count = Math.min(maxPackages, Math.max(flights.length, hotels.length));

  for (let i = 0; i < count; i++) {
    const flight = flights[i % flights.length];
    const hotel = hotels[i % hotels.length];
    const nights = calcNights(hotel.checkInDate, hotel.checkOutDate);

    const hotelStayTotal =
      hotel.totalPrice ?? (hotel.pricePerNight ? hotel.pricePerNight * nights : undefined);
    if (!hotelStayTotal) continue;

    const estimatedTotal = Math.round(flight.price + hotelStayTotal);

    packages.push({
      id: `pkg-${origin}-${destination}-${i}-${estimatedTotal}`,
      title: `${destination} · ${nights}-Night Trip`,
      destination,
      origin,
      airportCode,
      startDate: hotel.checkInDate,
      endDate: hotel.checkOutDate,
      nights,
      flight,
      hotel,
      estimatedTotal,
      currency,
      estimateLabel: "Estimated total — not a bookable package",
      itineraryHighlights,
      imageUrl: hotel.imageUrl ?? fallbackImageUrl,
      priceCheckedAt: oldestTimestamp(flight.priceCheckedAt, hotel.priceCheckedAt),
    });
  }

  return packages.sort((a, b) => a.estimatedTotal - b.estimatedTotal);
}

/**
 * Combines live Explore discovery entries (which carry real flight_price +
 * hotel_price from Google Travel Explore) with a fetched hotel when direct
 * flight quotes aren't available.
 */
export function synthesizeExploreFlightOffer(
  dest: DestinationIdea,
  origin: string
): FlightOffer | null {
  if (!dest.flightPrice || !dest.airportCode || !dest.startDate) {
    return null;
  }

  return {
    id: `exp-fl-${origin}-${dest.airportCode}-${dest.startDate}`,
    airline: "Multiple airlines",
    origin,
    destination: dest.airportCode,
    stops: 0,
    price: dest.flightPrice,
    currency: dest.currency,
    tripType: dest.endDate ? "round_trip" : "one_way",
    departureDate: dest.startDate,
    returnDate: dest.endDate,
    bookingSource: "Google Travel Explore",
    bookingUrl: dest.bookingUrl,
    priceCheckedAt: dest.priceCheckedAt,
  };
}
