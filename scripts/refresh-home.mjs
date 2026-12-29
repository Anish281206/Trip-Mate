// Triggers the daily homepage cache refresh using CRON_SECRET from .env.local.
// Usage: npm run refresh:home            (uses cache if still fresh)
//        npm run refresh:home -- --force (forces a live SerpApi refresh)
import { existsSync } from "node:fs";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

const secret = process.env.CRON_SECRET?.trim();
const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const force = process.argv.includes("--force");

if (!secret) {
  console.error("CRON_SECRET is missing in .env.local");
  process.exit(1);
}

const url = `${baseUrl}/api/cron/refresh-home${force ? "?force=1" : ""}`;
console.log(`POST ${url}`);

try {
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}` },
  });
  const body = await res.json().catch(() => ({}));
  console.log(`HTTP ${res.status}`);
  console.log(JSON.stringify(body, null, 2));
  process.exit(res.ok ? 0 : 1);
} catch (err) {
  console.error(
    `Could not reach ${baseUrl}. Is "npm run dev" running in another terminal?\n`,
    err instanceof Error ? err.message : err
  );
  process.exit(1);
}
