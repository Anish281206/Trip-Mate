// Automated Phase 6 security & architecture audit for Tripmate.
// Usage: npm run verify:security
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const FORBIDDEN_IN_CLIENT = [
  "OPENROUTER_API_KEY",
  "SERPAPI_API_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "CRON_SECRET",
  "lib/supabase/admin",
  "lib/serpapi/",
  "lib/openrouter/",
];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...walk(full));
    } else if (/\.(ts|tsx|js|mjs)$/.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

const failures = [];
const files = walk("src");

// 1. Ensure no secret keys or server-only modules leak into "use client" files
for (const file of files) {
  const src = readFileSync(file, "utf8");
  const isClient =
    src.trimStart().startsWith('"use client"') ||
    src.trimStart().startsWith("'use client'");

  if (isClient) {
    for (const token of FORBIDDEN_IN_CLIENT) {
      if (src.includes(token)) {
        failures.push(`Client file ${file} references server-only "${token}"`);
      }
    }
  }

  if (src.includes("NEXT_PUBLIC_OPENROUTER") || src.includes("NEXT_PUBLIC_SERPAPI") || src.includes("NEXT_PUBLIC_SUPABASE_SERVICE")) {
    failures.push(`File ${file} exposes a secret via NEXT_PUBLIC_ prefix`);
  }
}

// 2. Ensure .gitignore ignores .env.local
const gitignore = readFileSync(".gitignore", "utf8");
if (!gitignore.includes(".env*.local") && !gitignore.includes(".env.local")) {
  failures.push(".gitignore does not exclude .env.local");
}

// 3. Ensure RLS is enabled on all 6 tables in migration 0001
const sql = readFileSync("supabase/migrations/0001_initial_schema.sql", "utf8").toLowerCase();
for (const table of [
  "profiles",
  "chats",
  "messages",
  "itineraries",
  "search_cache",
  "ai_rate_limits",
]) {
  if (!sql.includes(`alter table public.${table} enable row level security`)) {
    failures.push(`RLS missing on table public.${table}`);
  }
}

// 4. Ensure AI chat endpoint enforces requireUser + checkAiRateLimit
const aiRoute = readFileSync("src/app/api/ai/chat/route.ts", "utf8");
if (!aiRoute.includes("requireUser(") || !aiRoute.includes("checkAiRateLimit(")) {
  failures.push("/api/ai/chat/route.ts is missing auth or rate-limit enforcement");
}

// 5. Ensure cron endpoint uses timingSafeEqual
const cronRoute = readFileSync("src/app/api/cron/refresh-home/route.ts", "utf8");
if (!cronRoute.includes("timingSafeEqual")) {
  failures.push("/api/cron/refresh-home/route.ts is missing constant-time secret verification");
}

if (failures.length > 0) {
  console.error("SECURITY AUDIT FAILED:");
  for (const f of failures) console.error(` - ${f}`);
  process.exit(1);
}

console.log(`Security audit passed across ${files.length} source files:`);
console.log(" - Server-only secrets isolated from all client components");
console.log(" - RLS enabled on all 6 database tables");
console.log(" - AI chat endpoint authenticated + rate-limited");
console.log(" - Daily cache cron endpoint protected with timingSafeEqual");
console.log(" - .env.local excluded from Git");
