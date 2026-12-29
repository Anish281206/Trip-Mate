import { z } from "zod";

const serverEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  OPENROUTER_API_KEY: z.string().min(1).optional(),
  OPENROUTER_MODEL: z.string().min(1).default("nvidia/nemotron-3.5-super-vl:free"),
  SERPAPI_API_KEY: z.string().min(1).optional(),
  CRON_SECRET: z.string().min(1).optional(),
  DEFAULT_ORIGIN_IATA: z.string().length(3).default("BOM"),
  DEFAULT_CURRENCY: z.string().length(3).default("INR"),
  DEFAULT_GL: z.string().min(2).max(2).default("in"),
  DEFAULT_HL: z.string().min(2).max(5).default("en"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

function emptyToUndefined(value: string | undefined): string | undefined {
  if (!value || value.trim() === "") return undefined;
  return value.trim();
}

export function getServerEnv(): ServerEnv {
  return serverEnvSchema.parse({
    NEXT_PUBLIC_SITE_URL:
      emptyToUndefined(process.env.NEXT_PUBLIC_SITE_URL) ?? "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_URL: emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_URL),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: emptyToUndefined(
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ),
    SUPABASE_SERVICE_ROLE_KEY: emptyToUndefined(
      process.env.SUPABASE_SERVICE_ROLE_KEY
    ),
    OPENROUTER_API_KEY: emptyToUndefined(process.env.OPENROUTER_API_KEY),
    OPENROUTER_MODEL:
      emptyToUndefined(process.env.OPENROUTER_MODEL) ??
      "nvidia/nemotron-3.5-super-vl:free",
    SERPAPI_API_KEY: emptyToUndefined(process.env.SERPAPI_API_KEY),
    CRON_SECRET: emptyToUndefined(process.env.CRON_SECRET),
    DEFAULT_ORIGIN_IATA: (
      emptyToUndefined(process.env.DEFAULT_ORIGIN_IATA) ?? "BOM"
    ).toUpperCase(),
    DEFAULT_CURRENCY: (
      emptyToUndefined(process.env.DEFAULT_CURRENCY) ?? "INR"
    ).toUpperCase(),
    DEFAULT_GL: (emptyToUndefined(process.env.DEFAULT_GL) ?? "in").toLowerCase(),
    DEFAULT_HL: (emptyToUndefined(process.env.DEFAULT_HL) ?? "en").toLowerCase(),
  });
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}
