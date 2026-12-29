import crypto from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getServerEnv } from "@/lib/env";
import { refreshHomepageCache } from "@/lib/cache/refreshHomepage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function secretsMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function isAuthorized(request: NextRequest): { ok: boolean; reason?: string } {
  const env = getServerEnv();
  if (!env.CRON_SECRET) {
    return {
      ok: false,
      reason: "CRON_SECRET is not configured in the server environment.",
    };
  }

  const authHeader = request.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const customHeader = request.headers.get("x-cron-secret")?.trim() ?? "";
  const provided = bearerToken || customHeader;

  if (!provided) {
    return {
      ok: false,
      reason:
        "Unauthorized: missing secret. Send header 'Authorization: Bearer <CRON_SECRET>' or run 'npm run refresh:home'.",
    };
  }

  if (!secretsMatch(provided, env.CRON_SECRET)) {
    return {
      ok: false,
      reason:
        "Unauthorized: secret does not match CRON_SECRET. If you changed .env.local, restart 'npm run dev'.",
    };
  }

  return { ok: true };
}

async function handleRefresh(request: NextRequest) {
  const auth = isAuthorized(request);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.reason },
      { status: auth.reason?.startsWith("Unauthorized") ? 401 : 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const force = searchParams.get("force") === "1";

  const result = await refreshHomepageCache(force);

  if (!result.ok) {
    const status =
      result.code === "QUOTA_EXCEEDED"
        ? 429
        : result.code === "MISSING_SERVICE_ROLE" || result.code === "MISSING_KEY"
          ? 503
          : 502;
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status }
    );
  }

  return NextResponse.json({
    ok: true,
    origin: result.data.origin,
    currency: result.data.currency,
    counts: {
      destinations: result.data.destinations.length,
      hotels: result.data.hotels.length,
      packages: result.data.packages.length,
    },
    warnings: result.data.warnings,
    meta: result.meta,
  });
}

export async function GET(request: NextRequest) {
  return handleRefresh(request);
}

export async function POST(request: NextRequest) {
  return handleRefresh(request);
}
