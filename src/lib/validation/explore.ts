import { z } from "zod";

export const EXPLORE_TABS = [
  "destinations",
  "hotels",
  "flights",
  "packages",
] as const;

export type ExploreTab = (typeof EXPLORE_TABS)[number];

/**
 * Common city -> IATA lookup so users can type either "Goa" or "GOI"
 * when searching flights and packages.
 */
const CITY_TO_IATA: Record<string, { iata: string; city: string }> = {
  mumbai: { iata: "BOM", city: "Mumbai, India" },
  bom: { iata: "BOM", city: "Mumbai, India" },
  goa: { iata: "GOI", city: "Goa, India" },
  goi: { iata: "GOI", city: "Goa, India" },
  delhi: { iata: "DEL", city: "New Delhi, India" },
  "new delhi": { iata: "DEL", city: "New Delhi, India" },
  del: { iata: "DEL", city: "New Delhi, India" },
  bangalore: { iata: "BLR", city: "Bengaluru, India" },
  bengaluru: { iata: "BLR", city: "Bengaluru, India" },
  blr: { iata: "BLR", city: "Bengaluru, India" },
  jaipur: { iata: "JAI", city: "Jaipur, India" },
  jai: { iata: "JAI", city: "Jaipur, India" },
  udaipur: { iata: "UDR", city: "Udaipur, India" },
  udr: { iata: "UDR", city: "Udaipur, India" },
  kochi: { iata: "COK", city: "Kochi, Kerala" },
  cochin: { iata: "COK", city: "Kochi, Kerala" },
  kerala: { iata: "COK", city: "Kochi, Kerala" },
  cok: { iata: "COK", city: "Kochi, Kerala" },
  chennai: { iata: "MAA", city: "Chennai, India" },
  maa: { iata: "MAA", city: "Chennai, India" },
  kolkata: { iata: "CCU", city: "Kolkata, India" },
  ccu: { iata: "CCU", city: "Kolkata, India" },
  hyderabad: { iata: "HYD", city: "Hyderabad, India" },
  hyd: { iata: "HYD", city: "Hyderabad, India" },
  srinagar: { iata: "SXR", city: "Srinagar, Kashmir" },
  kashmir: { iata: "SXR", city: "Srinagar, Kashmir" },
  sxr: { iata: "SXR", city: "Srinagar, Kashmir" },
  leh: { iata: "IXL", city: "Leh, Ladakh" },
  ladakh: { iata: "IXL", city: "Leh, Ladakh" },
  ixl: { iata: "IXL", city: "Leh, Ladakh" },
  andaman: { iata: "IXZ", city: "Port Blair, Andaman" },
  "port blair": { iata: "IXZ", city: "Port Blair, Andaman" },
  ixz: { iata: "IXZ", city: "Port Blair, Andaman" },
  varanasi: { iata: "VNS", city: "Varanasi, India" },
  vns: { iata: "VNS", city: "Varanasi, India" },
  amritsar: { iata: "ATQ", city: "Amritsar, India" },
  atq: { iata: "ATQ", city: "Amritsar, India" },
  dubai: { iata: "DXB", city: "Dubai, UAE" },
  dxb: { iata: "DXB", city: "Dubai, UAE" },
  bangkok: { iata: "BKK", city: "Bangkok, Thailand" },
  thailand: { iata: "BKK", city: "Bangkok, Thailand" },
  bkk: { iata: "BKK", city: "Bangkok, Thailand" },
  phuket: { iata: "HKT", city: "Phuket, Thailand" },
  hkt: { iata: "HKT", city: "Phuket, Thailand" },
  bali: { iata: "DPS", city: "Bali, Indonesia" },
  denpasar: { iata: "DPS", city: "Bali, Indonesia" },
  dps: { iata: "DPS", city: "Bali, Indonesia" },
  singapore: { iata: "SIN", city: "Singapore" },
  sin: { iata: "SIN", city: "Singapore" },
  maldives: { iata: "MLE", city: "Male, Maldives" },
  male: { iata: "MLE", city: "Male, Maldives" },
  mle: { iata: "MLE", city: "Male, Maldives" },
  colombo: { iata: "CMB", city: "Colombo, Sri Lanka" },
  "sri lanka": { iata: "CMB", city: "Colombo, Sri Lanka" },
  cmb: { iata: "CMB", city: "Colombo, Sri Lanka" },
  kathmandu: { iata: "KTM", city: "Kathmandu, Nepal" },
  nepal: { iata: "KTM", city: "Kathmandu, Nepal" },
  ktm: { iata: "KTM", city: "Kathmandu, Nepal" },
  vietnam: { iata: "SGN", city: "Ho Chi Minh City, Vietnam" },
  hanoi: { iata: "HAN", city: "Hanoi, Vietnam" },
  han: { iata: "HAN", city: "Hanoi, Vietnam" },
  sgn: { iata: "SGN", city: "Ho Chi Minh City, Vietnam" },
  kuala: { iata: "KUL", city: "Kuala Lumpur, Malaysia" },
  "kuala lumpur": { iata: "KUL", city: "Kuala Lumpur, Malaysia" },
  malaysia: { iata: "KUL", city: "Kuala Lumpur, Malaysia" },
  kul: { iata: "KUL", city: "Kuala Lumpur, Malaysia" },
  london: { iata: "LHR", city: "London, UK" },
  lhr: { iata: "LHR", city: "London, UK" },
  paris: { iata: "CDG", city: "Paris, France" },
  cdg: { iata: "CDG", city: "Paris, France" },
  tokyo: { iata: "NRT", city: "Tokyo, Japan" },
  japan: { iata: "NRT", city: "Tokyo, Japan" },
  nrt: { iata: "NRT", city: "Tokyo, Japan" },
};

export function resolveLocationInput(raw: string): {
  iata: string | null;
  cityLabel: string;
} {
  const cleaned = raw.trim();
  const key = cleaned.toLowerCase().replace(/,.*$/, "").trim();

  if (CITY_TO_IATA[key]) {
    return {
      iata: CITY_TO_IATA[key].iata,
      cityLabel: CITY_TO_IATA[key].city,
    };
  }

  if (/^[A-Za-z]{3}$/.test(cleaned)) {
    const upper = cleaned.toUpperCase();
    return {
      iata: upper,
      cityLabel: CITY_TO_IATA[upper.toLowerCase()]?.city ?? upper,
    };
  }

  // Check if user wrote "Goa (GOI)" or "BOM - Mumbai"
  const parenMatch = cleaned.match(/\(([A-Za-z]{3})\)/);
  if (parenMatch) {
    const code = parenMatch[1].toUpperCase();
    return {
      iata: code,
      cityLabel: cleaned.replace(/\s*\([A-Za-z]{3}\)\s*/, "").trim() || code,
    };
  }

  return { iata: null, cityLabel: cleaned };
}

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format.");

export const exploreSearchQuerySchema = z.object({
  tab: z.enum(EXPLORE_TABS).default("destinations"),
  origin: z.string().trim().max(60).optional(),
  destination: z.string().trim().max(120).optional(),
  startDate: isoDate.optional(),
  endDate: isoDate.optional(),
  adults: z.coerce.number().int().min(1).max(9).default(2),
  tripType: z.enum(["all", "round_trip", "one_way", "weekend", "week", "extended"]).default("all"),
  maxPrice: z.coerce.number().positive().optional(),
  minRating: z.coerce.number().min(1).max(5).optional(),
});

export type ExploreSearchQuery = z.infer<typeof exploreSearchQuerySchema>;
