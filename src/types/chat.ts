import type {
  DestinationIdea,
  FlightOffer,
  HotelOffer,
  ImageResult,
  PlaceResult,
} from "./travel";

export interface ToolActivity {
  id: string;
  name: string;
  label: string;
  status: "running" | "done" | "error";
  summary?: string;
}

export interface AssistantMetadata {
  images?: ImageResult[];
  flights?: FlightOffer[];
  hotels?: HotelOffer[];
  places?: PlaceResult[];
  destinations?: DestinationIdea[];
  itinerary?: { id: string; title: string };
  tools?: ToolActivity[];
  warnings?: string[];
  stale?: boolean;
  aborted?: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  metadata: AssistantMetadata;
  createdAt: string;
  pending?: boolean;
}

export interface ChatSummary {
  id: string;
  title: string;
  updated_at: string;
}

/** Server-Sent Events emitted by /api/ai/chat */
export type ChatStreamEvent =
  | { type: "chat"; chatId: string; title: string }
  | { type: "token"; text: string }
  | { type: "tool_start"; id: string; name: string; label: string }
  | { type: "tool_end"; id: string; name: string; ok: boolean; summary: string }
  | { type: "metadata"; metadata: AssistantMetadata }
  | { type: "itinerary_saved"; id: string; title: string }
  | { type: "warning"; message: string }
  | { type: "error"; message: string }
  | { type: "done"; messageId: string | null };

export interface ItineraryDay {
  day: number;
  date?: string;
  title: string;
  morning?: string;
  afternoon?: string;
  evening?: string;
  estimated_cost?: number;
  notes?: string;
}

export interface ItineraryCostItem {
  category: string;
  description: string;
  amount: number;
  basis: "live_quote" | "estimate";
  offer_id?: string;
  source?: string;
  checked_at?: string;
  booking_url?: string;
}

export interface ItineraryStructuredData {
  summary?: string;
  days: ItineraryDay[];
  cost_breakdown: ItineraryCostItem[];
  estimated_total: number;
  booking_guidance: string[];
  flights: FlightOffer[];
  hotels: HotelOffer[];
  places: PlaceResult[];
  images: ImageResult[];
  generated_at: string;
}
