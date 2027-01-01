import { after } from "next/server";
import { getServerEnv } from "@/lib/env";
import { readHomepageCache } from "@/lib/cache/searchCache";
import { refreshHomepageCache } from "@/lib/cache/refreshHomepage";
import { HeroPrompt } from "@/components/home/HeroPrompt";
import { FeaturedSection } from "@/components/home/FeaturedSection";

export const revalidate = 300;

export default async function HomePage() {
  const env = getServerEnv();
  const featuredResult = await readHomepageCache();

  // Self-healing once-a-day refresh: if the 24h cache expired (e.g. Vercel
  // Hobby cron jitter/miss), serve the cached page immediately and refresh
  // once in the background under a DB lease so visits never block or duplicate.
  if (featuredResult.ok && featuredResult.meta.isStale) {
    after(async () => {
      try {
        await refreshHomepageCache(false);
      } catch {
        // Keep serving last cached result cleanly
      }
    });
  }

  const leadDest = featuredResult.ok
    ? featuredResult.data.destinations.find((d) => Boolean(d.imageUrl))
    : undefined;

  return (
    <div className="space-y-10 sm:space-y-14">
      <HeroPrompt
        origin={env.DEFAULT_ORIGIN_IATA}
        currency={env.DEFAULT_CURRENCY}
        backdropImageUrl={leadDest?.imageUrl}
        backdropDestination={leadDest?.name}
      />
      <FeaturedSection
        result={featuredResult}
        origin={env.DEFAULT_ORIGIN_IATA}
        currency={env.DEFAULT_CURRENCY}
      />
    </div>
  );
}
