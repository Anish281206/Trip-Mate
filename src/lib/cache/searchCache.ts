import crypto from "crypto";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { getServerEnv } from "@/lib/env";
import type { CacheEngine } from "@/types/database";
import type {
  CachedResult,
  HomepageFeaturedPayload,
  LiveDataErrorCode,
} from "@/types/travel";

export const CACHE_TTL_MS = {
  flights: 60 * 60 * 1000, // 1 hour
  hotels: 60 * 60 * 1000, // 1 hour
  destinations: 24 * 60 * 60 * 1000, // 24 hours
  maps: 24 * 60 * 60 * 1000, // 24 hours
  images: 48 * 60 * 60 * 1000, // 48 hours
  homepage: 24 * 60 * 60 * 1000, // 24 hours
} as const;

export function getHomepageCacheKey(origin?: string, currency?: string): string {
  const env = getServerEnv();
  const o = (origin ?? env.DEFAULT_ORIGIN_IATA).toUpperCase();
  const c = (currency ?? env.DEFAULT_CURRENCY).toUpperCase();
  return `homepage_featured:${o}:${c}`;
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const sortedKeys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined && obj[k] !== "")
    .sort();
  return `{${sortedKeys
    .map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`)
    .join(",")}}`;
}

export function buildCacheKey(
  engine: CacheEngine,
  params: Record<string, unknown>
): string {
  const normalized = stableStringify(params);
  const hash = crypto.createHash("sha256").update(normalized).digest("hex");
  return `${engine}:${hash.slice(0, 32)}`;
}

export class LiveFetchError extends Error {
  code: LiveDataErrorCode;
  quotaExceeded: boolean;

  constructor(
    message: string,
    code: LiveDataErrorCode = "API_ERROR",
    quotaExceeded = false
  ) {
    super(message);
    this.name = "LiveFetchError";
    this.code = code;
    this.quotaExceeded = quotaExceeded;
  }
}

interface CacheRowLike<T> {
  cache_key: string;
  response_data: T;
  fetched_at: string;
  expires_at: string;
  last_error: string | null;
}

/**
 * Wraps any server-side SerpApi fetcher with persistent Supabase caching,
 * TTL control, and stale-while-error fallback. Never invents data.
 */
export async function withSearchCache<T>(options: {
  engine: CacheEngine;
  params: Record<string, unknown>;
  ttlMs: number;
  cacheKeyOverride?: string;
  forceRefresh?: boolean;
  fetcher: (fetchedAtIso: string) => Promise<T>;
}): Promise<CachedResult<T>> {
  const { engine, params, ttlMs, cacheKeyOverride, forceRefresh = false, fetcher } =
    options;
  const cacheKey = cacheKeyOverride ?? buildCacheKey(engine, params);
  const admin = createSupabaseAdminClient();

  let existingRow: CacheRowLike<T> | null = null;

  if (admin) {
    const { data } = await admin
      .from("search_cache")
      .select("cache_key, response_data, fetched_at, expires_at, last_error")
      .eq("cache_key", cacheKey)
      .maybeSingle();

    if (data) {
      existingRow = data as unknown as CacheRowLike<T>;
      const expiresMs = new Date(existingRow.expires_at).getTime();
      if (!forceRefresh && Number.isFinite(expiresMs) && expiresMs > Date.now()) {
        return {
          ok: true,
          data: existingRow.response_data,
          meta: {
            source: "serpapi",
            fetchedAt: existingRow.fetched_at,
            expiresAt: existingRow.expires_at,
            isStale: false,
          },
        };
      }
    }
  }

  // Execute live fetch
  const nowIso = new Date().toISOString();
  const expiresIso = new Date(Date.now() + ttlMs).toISOString();

  try {
    const freshData = await fetcher(nowIso);

    if (admin) {
      await admin.from("search_cache").upsert(
        {
          cache_key: cacheKey,
          engine,
          query_params: params,
          response_data: freshData as unknown as Record<string, unknown>,
          fetched_at: nowIso,
          expires_at: expiresIso,
          last_error: null,
          last_error_at: null,
        },
        { onConflict: "cache_key" }
      );
    }

    return {
      ok: true,
      data: freshData,
      meta: {
        source: "serpapi",
        fetchedAt: nowIso,
        expiresAt: expiresIso,
        isStale: false,
      },
    };
  } catch (error) {
    const errMessage =
      error instanceof Error ? error.message : "Live travel search failed.";
    const code: LiveDataErrorCode =
      error instanceof LiveFetchError ? error.code : "API_ERROR";
    const quotaExceeded =
      error instanceof LiveFetchError ? error.quotaExceeded : false;

    if (admin && existingRow) {
      await admin
        .from("search_cache")
        .update({
          last_error: errMessage,
          last_error_at: nowIso,
        })
        .eq("cache_key", cacheKey);
    }

    // Stale-while-error fallback: return last genuine cached data with its original timestamp
    if (existingRow) {
      return {
        ok: true,
        data: existingRow.response_data,
        meta: {
          source: "serpapi",
          fetchedAt: existingRow.fetched_at,
          expiresAt: existingRow.expires_at,
          isStale: true,
          staleReason: errMessage,
        },
      };
    }

    return {
      ok: false,
      error: errMessage,
      code,
      quotaExceeded,
    };
  }
}

export const HOMEPAGE_CACHE_TAG = "homepage-featured";

async function fetchHomepageCacheFromDb(): Promise<
  CachedResult<HomepageFeaturedPayload>
> {
  const env = getServerEnv();
  const cacheKey = getHomepageCacheKey(env.DEFAULT_ORIGIN_IATA, env.DEFAULT_CURRENCY);

  const pubConfig = getSupabasePublicConfig();
  const client =
    createSupabaseAdminClient() ??
    (pubConfig
      ? createClient(pubConfig.url, pubConfig.anonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : null);

  if (!client) {
    return {
      ok: false,
      code: "API_ERROR",
      error:
        "Supabase is not configured yet, so cached homepage recommendations cannot be loaded.",
    };
  }

  try {
    const { data, error } = await client
      .from("search_cache")
      .select("cache_key, response_data, fetched_at, expires_at, last_error")
      .eq("cache_key", cacheKey)
      .eq("engine", "homepage_featured")
      .maybeSingle();

    if (error) {
      return {
        ok: false,
        code: "API_ERROR",
        error: `Could not read homepage cache: ${error.message}`,
      };
    }

    if (!data) {
      return {
        ok: false,
        code: "NO_DATA",
        error:
          "The daily homepage cache has not been populated yet. Run 'npm run refresh:home -- --force' once.",
      };
    }

    const row = data as unknown as CacheRowLike<HomepageFeaturedPayload>;
    const expiresMs = new Date(row.expires_at).getTime();
    const isExpired = !Number.isFinite(expiresMs) || expiresMs <= Date.now();

    return {
      ok: true,
      data: row.response_data,
      meta: {
        source: "serpapi",
        fetchedAt: row.fetched_at,
        expiresAt: row.expires_at,
        isStale: isExpired || Boolean(row.last_error),
        staleReason:
          row.last_error ??
          (isExpired
            ? "Showing the last cached daily recommendations until the next refresh."
            : undefined),
      },
    };
  } catch (err) {
    return {
      ok: false,
      code: "API_ERROR",
      error:
        err instanceof Error
          ? err.message
          : "Unexpected error reading homepage cache.",
    };
  }
}

const getCachedHomepagePayload = unstable_cache(
  fetchHomepageCacheFromDb,
  ["tripmate-homepage-featured-v1"],
  {
    revalidate: 300,
    tags: [HOMEPAGE_CACHE_TAG],
  }
);

/**
 * Reads the daily cached homepage payload via Next.js in-memory Data Cache
 * (<5ms) backed by Supabase. NEVER triggers a live SerpApi call on page visit.
 */
export async function readHomepageCache(): Promise<
  CachedResult<HomepageFeaturedPayload>
> {
  return getCachedHomepagePayload();
}
