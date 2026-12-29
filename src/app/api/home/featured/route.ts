import { NextResponse } from "next/server";
import { readHomepageCache } from "@/lib/cache/searchCache";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await readHomepageCache();

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error, code: result.code },
      { status: result.code === "NO_DATA" ? 404 : 503 }
    );
  }

  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
