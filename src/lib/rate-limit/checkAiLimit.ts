import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: string | null;
  error?: string;
}

const LIMITS = [
  { limit: 8, windowSeconds: 60, label: "minute" },
  { limit: 60, windowSeconds: 60 * 60, label: "hour" },
] as const;

/**
 * Per-user AI rate limit backed by the atomic check_ai_rate_limit Postgres RPC.
 * Fails closed: if the limiter is unavailable, the request is rejected.
 */
export async function checkAiRateLimit(userId: string): Promise<RateLimitResult> {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: null,
      error: "Rate limiter unavailable: SUPABASE_SERVICE_ROLE_KEY is not configured.",
    };
  }

  let minRemaining = Number.POSITIVE_INFINITY;

  for (const { limit, windowSeconds, label } of LIMITS) {
    const { data, error } = await admin.rpc("check_ai_rate_limit", {
      p_user_id: userId,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });

    if (error) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: null,
        error: `Rate limiter error: ${error.message}`,
      };
    }

    const row = (Array.isArray(data) ? data[0] : data) as
      | { allowed: boolean; remaining: number; reset_at: string }
      | undefined;

    if (!row) {
      return { allowed: false, remaining: 0, resetAt: null, error: "Rate limiter returned no data." };
    }

    if (!row.allowed) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: row.reset_at,
        error: `You've reached the limit of ${limit} AI messages per ${label}. Please try again after ${new Date(
          row.reset_at
        ).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}.`,
      };
    }

    minRemaining = Math.min(minRemaining, row.remaining);
  }

  return {
    allowed: true,
    remaining: Number.isFinite(minRemaining) ? minRemaining : 0,
    resetAt: null,
  };
}
