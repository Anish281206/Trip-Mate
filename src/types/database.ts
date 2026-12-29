export type ThemePreference = "light" | "dark" | "system";

export interface ProfileRow {
  id: string;
  full_name: string;
  phone: string | null;
  age: number | null;
  email: string;
  avatar_url: string | null;
  theme_preference: ThemePreference;
  created_at: string;
  updated_at: string;
}

export interface ChatRow {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface MessageRow {
  id: string;
  chat_id: string;
  user_id: string;
  role: "user" | "assistant" | "tool";
  content: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface ItineraryRow {
  id: string;
  user_id: string;
  chat_id: string;
  title: string;
  destination: string;
  origin: string | null;
  start_date: string | null;
  end_date: string | null;
  travellers: number | null;
  budget_amount: number | null;
  currency: string;
  markdown_content: string;
  structured_data: Record<string, unknown>;
  created_at: string;
}

export type CacheEngine =
  | "google_flights"
  | "google_hotels"
  | "google_travel_explore"
  | "google_maps"
  | "google_images"
  | "homepage_featured";

export interface SearchCacheRow {
  cache_key: string;
  engine: CacheEngine;
  query_params: Record<string, unknown>;
  response_data: Record<string, unknown>;
  fetched_at: string;
  expires_at: string;
  last_error: string | null;
  last_error_at: string | null;
}
