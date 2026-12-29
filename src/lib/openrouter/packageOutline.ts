import { getServerEnv } from "@/lib/env";
import { ThinkFilter } from "@/lib/openrouter/client";
import type { PlaceResult } from "@/types/travel";

/**
 * Generates a short day-by-day AI itinerary summary for an Estimated Travel
 * Package, grounded strictly in verified Google Maps attractions. Falls back
 * cleanly to the verified attractions list if the free model is busy.
 */
export async function generateGroundedPackageHighlights(options: {
  destination: string;
  nights: number;
  places: PlaceResult[];
}): Promise<string[]> {
  const { destination, nights, places } = options;
  const days = Math.min(Math.max(nights, 1), 6);
  const placeNames = places.map((p) => p.name).filter(Boolean);

  const fallbackFromPlaces = (): string[] => {
    if (placeNames.length === 0) {
      return [
        `Open in AI Planner for a custom ${days}-day ${destination} itinerary`,
      ];
    }
    const bullets: string[] = [];
    for (let d = 0; d < Math.min(days, 4); d++) {
      const p1 = placeNames[(d * 2) % placeNames.length];
      const p2 = placeNames[(d * 2 + 1) % placeNames.length];
      bullets.push(
        p1 && p2 && p1 !== p2
          ? `Day ${d + 1}: Visit ${p1} & ${p2}`
          : `Day ${d + 1}: Explore ${p1}`
      );
    }
    return bullets;
  };

  const env = getServerEnv();
  if (!env.OPENROUTER_API_KEY || placeNames.length === 0) {
    return fallbackFromPlaces();
  }

  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": env.NEXT_PUBLIC_SITE_URL,
        "X-Title": "Tripmate",
      },
      body: JSON.stringify({
        model: env.OPENROUTER_MODEL,
        temperature: 0.3,
        max_tokens: 350,
        messages: [
          {
            role: "system",
            content:
              "Write a compact day-by-day trip outline using ONLY the provided verified places. Never mention prices, hotels, flights, or unverified venues. Output 2 to 4 plain lines, each starting with 'Day N: ' (under 90 chars per line).",
          },
          {
            role: "user",
            content: `Destination: ${destination}\nDays: ${Math.min(days, 4)}\nVerified places: ${placeNames.slice(0, 8).join(", ")}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(2500),
    });

    if (!res.ok) return fallbackFromPlaces();
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = json.choices?.[0]?.message?.content ?? "";
    const filter = new ThinkFilter();
    const cleaned = (filter.push(raw) + filter.flush()).trim();

    const lines = cleaned
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-*•\s]+/, "").trim())
      .filter((l) => /^Day\s+\d+/i.test(l))
      .slice(0, 4);

    return lines.length > 0 ? lines : fallbackFromPlaces();
  } catch {
    return fallbackFromPlaces();
  }
}
