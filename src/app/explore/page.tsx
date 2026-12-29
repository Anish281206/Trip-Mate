import { getServerEnv } from "@/lib/env";
import { readHomepageCache } from "@/lib/cache/searchCache";
import { EXPLORE_TABS, type ExploreTab } from "@/lib/validation/explore";
import { ExploreClient } from "@/components/explore/ExploreClient";

export const metadata = {
  title: "Explore & Compare",
};

export const dynamic = "force-dynamic";

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  const requestedTab = params.tab?.toLowerCase();
  const initialTab: ExploreTab = EXPLORE_TABS.includes(
    requestedTab as ExploreTab
  )
    ? (requestedTab as ExploreTab)
    : "destinations";

  const env = getServerEnv();
  const initialFeatured = await readHomepageCache();

  return (
    <ExploreClient
      initialTab={initialTab}
      defaultOrigin={env.DEFAULT_ORIGIN_IATA}
      initialFeatured={initialFeatured}
    />
  );
}
