import React from "react";
import { NextResponse, type NextRequest } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { z } from "zod";
import { requireUser } from "@/lib/auth/requireUser";
import {
  ItineraryDocument,
  type EmbeddedPdfImage,
} from "@/lib/pdf/ItineraryDocument";
import type { ItineraryRow } from "@/types/database";
import type { ItineraryStructuredData } from "@/types/chat";
import type { ImageResult } from "@/types/travel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const idSchema = z.string().uuid();

// React-PDF supports JPEG and PNG reliably. Verify magic bytes so mislabelled
// WebP/HTML/SVG responses never crash PDF generation.
function detectSupportedMime(bytes: Uint8Array): "image/jpeg" | "image/png" | null {
  if (
    bytes.length > 4 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    bytes.length > 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  return null;
}

async function fetchEmbeddableImage(img: ImageResult): Promise<EmbeddedPdfImage | null> {
  const candidates = [img.thumbnailUrl, img.imageUrl].filter(
    (u): u is string => typeof u === "string" && u.startsWith("https://")
  );

  for (const url of candidates) {
    try {
      const res = await fetch(url, {
        headers: {
          Accept: "image/jpeg,image/png;q=0.9,*/*;q=0.1",
          "User-Agent": "Tripmate-PDF/1.0",
        },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) continue;

      const arrayBuf = await res.arrayBuffer();
      if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 4 * 1024 * 1024) {
        continue;
      }

      const bytes = new Uint8Array(arrayBuf);
      const mime = detectSupportedMime(bytes);
      if (!mime) continue;

      const base64 = Buffer.from(arrayBuf).toString("base64");
      return {
        dataUri: `data:${mime};base64,${base64}`,
        title: img.title || "Destination",
        sourceName: img.sourceName,
      };
    } catch {
      // Try next candidate URL
    }
  }

  return null;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid itinerary id." }, { status: 400 });
  }

  const auth = await requireUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  // RLS ensures users can only fetch their own saved itineraries
  const { data: row, error } = await auth.supabase
    .from("itineraries")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!row) {
    return NextResponse.json({ error: "Itinerary not found." }, { status: 404 });
  }

  const itinerary = row as unknown as ItineraryRow;
  const structured = (itinerary.structured_data ?? {}) as unknown as ItineraryStructuredData;

  const rawImages: ImageResult[] = Array.isArray(structured.images)
    ? structured.images.slice(0, 5)
    : [];

  const fetched = await Promise.all(rawImages.map(fetchEmbeddableImage));
  const embeddedImages = fetched
    .filter((img): img is EmbeddedPdfImage => img !== null)
    .slice(0, 3);

  try {
    const docElement = React.createElement(ItineraryDocument, {
      itinerary,
      data: structured,
      images: embeddedImages,
    });
    const buffer = await renderToBuffer(
      docElement as Parameters<typeof renderToBuffer>[0]
    );

    const safeFilename =
      itinerary.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 60) || "tripmate-itinerary";

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeFilename}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to generate PDF.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
