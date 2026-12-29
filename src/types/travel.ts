export interface CacheMeta {
  source: "serpapi";
  fetchedAt: string;
  expiresAt: string;
  isStale: boolean;
  staleReason?: string;
}

export type LiveDataErrorCode =
  | "MISSING_KEY"
  | "MISSING_SERVICE_ROLE"
  | "QUOTA_EXCEEDED"
  | "API_ERROR"
  | "NO_DATA";

export type CachedResult<T> =
  | {
      ok: true;
      data: T;
      meta: CacheMeta;
    }
  | {
      ok: false;
      error: string;
      code: LiveDataErrorCode;
      quotaExceeded?: boolean;
    };

export interface FlightOffer {
  id: string;
  airline: string;
  airlineLogo?: string;
  flightNumber?: string;
  origin: string;
  destination: string;
  departureTime?: string;
  arrivalTime?: string;
  durationMinutes?: number;
  stops: number;
  price: number;
  currency: string;
  tripType: "round_trip" | "one_way";
  departureDate: string;
  returnDate?: string;
  bookingSource: string;
  bookingUrl: string;
  priceCheckedAt: string;
}

export interface HotelOffer {
  id: string;
  name: string;
  description?: string;
  location?: string;
  destination: string;
  rating?: number;
  reviews?: number;
  hotelClass?: number;
  pricePerNight?: number;
  totalPrice?: number;
  currency: string;
  amenities: string[];
  imageUrl?: string;
  checkInDate: string;
  checkOutDate: string;
  bookingSource: string;
  bookingUrl: string;
  priceCheckedAt: string;
}

export interface DestinationIdea {
  id: string;
  name: string;
  country?: string;
  airportCode?: string;
  description?: string;
  flightPrice?: number;
  hotelPrice?: number;
  currency: string;
  imageUrl?: string;
  startDate?: string;
  endDate?: string;
  durationDays?: number;
  tripType?: string;
  bookingSource: string;
  bookingUrl: string;
  priceCheckedAt: string;
}

export interface PlaceResult {
  id: string;
  name: string;
  category?: string;
  address?: string;
  rating?: number;
  reviews?: number;
  priceLevel?: string;
  openState?: string;
  thumbnail?: string;
  mapsUrl: string;
  source: string;
  fetchedAt: string;
}

export interface ImageResult {
  title: string;
  imageUrl: string;
  thumbnailUrl?: string;
  sourceName?: string;
  sourceUrl?: string;
  width?: number;
  height?: number;
  fetchedAt: string;
}

export interface EstimatedPackage {
  id: string;
  title: string;
  destination: string;
  origin: string;
  airportCode?: string;
  startDate: string;
  endDate: string;
  nights: number;
  flight: FlightOffer;
  hotel: HotelOffer;
  estimatedTotal: number;
  currency: string;
  estimateLabel: "Estimated total — not a bookable package";
  itineraryHighlights?: string[];
  imageUrl?: string;
  priceCheckedAt: string;
}

export interface HomepageFeaturedPayload {
  origin: string;
  currency: string;
  generatedAt: string;
  destinations: DestinationIdea[];
  hotels: HotelOffer[];
  packages: EstimatedPackage[];
  warnings: string[];
}
