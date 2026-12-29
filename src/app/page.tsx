import { getServerEnv } from "@/lib/env";
import { readHomepageCache } from "@/lib/cache/searchCache";
import { HeroPrompt } from "@/components/home/HeroPrompt";
import { FeaturedSection } from "@/components/home/FeaturedSection";

export const revalidate = 300;

export default async function HomePage() {
  const env = getServerEnv();
  const featuredResult = await readHomepageCache();

  return (
    <div className="space-y-8 sm:space-y-12">
      <HeroPrompt
        origin={env.DEFAULT_ORIGIN_IATA}
        currency={env.DEFAULT_CURRENCY}
      />
      <FeaturedSection
        result={featuredResult}
        origin={env.DEFAULT_ORIGIN_IATA}
        currency={env.DEFAULT_CURRENCY}
      />
    </div>
  );
}
