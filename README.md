# Tripmate — AI-Powered Live Trip Planner

Responsive, liquid-glass AI trip planning web app built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Supabase** (Auth + Postgres + RLS), **OpenRouter** (`nvidia/nemotron-3.5-super-vl:free`), and **SerpApi** (Google Flights, Hotels, Travel Explore, Maps, and Images).

---

## Key Features

- **Cerulean Liquid-Glass Design System (`#007BA7`)**: Frosted translucent surfaces, backdrop blur, specular highlights, matching dark mode with squash-and-stretch toggle, keyboard focus rings, skip link, and `prefers-reduced-motion` support.
- **Multi-Method Authentication**: Google OAuth, Email One-Time Code, Phone OTP, and Email + Password login; Sign up with name, phone, age, email, and password; horizontal slide transition; `"Welcome back, {name}"` toast; profile dropdown with Log out.
- **100% Live Travel Data (Zero Mock Data)**:
  - Server-only calls to SerpApi & OpenRouter.
  - Persistent SHA-256 Supabase `search_cache` (**1 hour** TTL for flights/hotels, **24–48 hours** for destinations/places/photos) + Next.js in-memory Data Cache (`<5ms` homepage & explore loads) + stale-while-error fallback preserving original `"Checked ..."` timestamps.
  - **Estimated Travel Packages** pair live flight + live hotel quotes + grounded day-by-day attraction outlines, explicitly badged **`Estimated total — not a bookable package`**.
- **AI Planner**: ChatGPT-style streaming interface, collapsible saved chat history sidebar, parallel SerpApi tool calling, anti-hallucination guardrails, Markdown tables/headings/lists, inline destination photos, verified booking cards, and server-side **"Download PDF"** export with embedded destination images.
- **Explore & Side-by-Side Comparison**: Search & filter Destinations, Hotels, Flights, and Packages by price (INR), rating, duration, and trip type; compare up to 4 offers side-by-side across providers with external booking links.

---

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env.local` and fill in your keys:
   ```env
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-publishable-or-anon-key>
   SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>

   OPENROUTER_API_KEY=<your-openrouter-key>
   OPENROUTER_MODEL=nvidia/nemotron-3.5-super-vl:free

   SERPAPI_API_KEY=<your-serpapi-key>
   CRON_SECRET=<long-random-hex-secret>

   DEFAULT_ORIGIN_IATA=BOM
   DEFAULT_CURRENCY=INR
   DEFAULT_GL=in
   DEFAULT_HL=en
   ```

3. **Run Supabase SQL Migrations**
   In Supabase Dashboard → **SQL Editor → New Query**, run in order:
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_grants.sql`

4. **Start the fast Turbopack dev server**
   ```bash
   npm run dev
   ```
   *(For maximum production speed locally, run `npm run build && npm run start`.)*

5. **Populate the daily homepage cache once**
   In a second terminal while the server is running:
   ```bash
   npm run refresh:home -- --force
   ```

---

## Deploying to Vercel

1. Push this repository to GitHub / GitLab / Bitbucket and import it into **Vercel**.
2. Add all environment variables from `.env.example` in **Vercel → Project Settings → Environment Variables**:
   - Set `NEXT_PUBLIC_SITE_URL` to your production URL (e.g. `https://tripmate.vercel.app`).
   - Vercel Cron automatically sends `Authorization: Bearer <CRON_SECRET>` to `/api/cron/refresh-home` on the daily schedule defined in `vercel.json` (`0 1 * * *` UTC / 6:30 AM IST).
3. In **Supabase → Authentication → URL Configuration**:
   - Update **Site URL** to `https://<your-vercel-domain>`
   - Add `https://<your-vercel-domain>/auth/callback` to **Redirect URLs**.
4. Deploy and trigger the initial homepage cache fill once:
   ```bash
   curl -X POST "https://<your-vercel-domain>/api/cron/refresh-home?force=1" \
     -H "Authorization: Bearer <CRON_SECRET>"
   ```

---

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Runs Next.js dev server with **Turbopack** for fast route compilation |
| `npm run build` | Creates an optimized production build |
| `npm run start` | Runs the compiled production server locally (fastest page loads) |
| `npm run refresh:home` | Refreshes the daily `BOM`/`INR` homepage cache |
| `npm run verify:security` | Audits client/server secret isolation, RLS, rate limits & cron auth |
| `npm run typecheck` | Runs TypeScript strict check (`tsc --noEmit`) |
| `npm run lint` | Runs ESLint across all source files |
