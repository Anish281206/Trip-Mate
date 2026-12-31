import { getServerEnv } from "@/lib/env";
import { readHomepageCache } from "@/lib/cache/searchCache";
import { HeroPrompt } from "@/components/home/HeroPrompt";
import { FeaturedSection } from "@/components/home/FeaturedSection";

export const revalidate = 300;

export default async function HomePage() {
  const env = getServerEnv();
  const featuredResult = await readHomepageCache();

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
