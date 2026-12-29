import { getServerEnv } from "@/lib/env";
import { LiveFetchError } from "@/lib/cache/searchCache";

const SERPAPI_BASE_URL = "https://serpapi.com/search.json";

function sanitizeErrorText(text: string, apiKey: string): string {
  if (!apiKey) return text;
  return text.split(apiKey).join("[REDACTED]");
}

function isQuotaMessage(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.includes("run out of searches") ||
    lower.includes("quota") ||
    lower.includes("exceeded") ||
    lower.includes("rate limit") ||
    lower.includes("too many requests") ||
    lower.includes("credit")
  );
}

export async function fetchSerpApi(
  engine: string,
  params: Record<string, string | number | boolean | undefined>
): Promise<Record<string, unknown>> {
  if (typeof window !== "undefined") {
    throw new Error("SerpApi must only be called on the server.");
  }

  const env = getServerEnv();
  const apiKey = env.SERPAPI_API_KEY;
  if (!apiKey) {
    throw new LiveFetchError(
      "SERPAPI_API_KEY is missing in .env.local. Live travel searches are unavailable.",
      "MISSING_KEY"
    );
  }

  const url = new URL(SERPAPI_BASE_URL);
  url.searchParams.set("engine", engine);
  url.searchParams.set("api_key", apiKey);

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
  } catch (error) {
    const raw =
      error instanceof Error ? error.message : "Network error calling SerpApi.";
    throw new LiveFetchError(
      `Could not reach live travel provider: ${sanitizeErrorText(raw, apiKey)}`,
      "API_ERROR"
    );
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new LiveFetchError(
      `Live travel provider returned an unreadable response (HTTP ${response.status}).`,
      "API_ERROR"
    );
  }

  const providerError =
    typeof payload.error === "string" ? payload.error : undefined;

  if (!response.ok || providerError) {
    const rawMessage =
      providerError ?? `SerpApi request failed with HTTP ${response.status}.`;
    const safeMessage = sanitizeErrorText(rawMessage, apiKey);
    const quotaHit = response.status === 429 || isQuotaMessage(safeMessage);

    throw new LiveFetchError(
      quotaHit
        ? "Live search quota has been reached. Showing the last cached result if available."
        : safeMessage,
      quotaHit ? "QUOTA_EXCEEDED" : "API_ERROR",
      quotaHit
    );
  }

  return payload;
}

export function extractNumericPrice(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const cleaned = value.replace(/[^0-9.]/g, "");
    const parsed = Number.parseFloat(cleaned);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
  }
  if (typeof value === "object" && value !== null) {
    const obj = value as Record<string, unknown>;
    return (
      extractNumericPrice(obj.extracted_lowest) ??
      extractNumericPrice(obj.extracted_price) ??
      extractNumericPrice(obj.lowest) ??
      extractNumericPrice(obj.price)
    );
  }
  return undefined;
}
