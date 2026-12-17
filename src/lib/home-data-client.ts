import type { PublicDiscovery } from "@/lib/public-discovery";

export type HomeData = {
  categories: string[];
  categoryNames: Record<string, string>;
  categoryDescriptions: Record<string, string>;
  categoryViews: Record<string, number>;
  discoveries: {
    top: PublicDiscovery[];
    topSecondary: PublicDiscovery[];
    side: PublicDiscovery[];
    sideHasMore: boolean;
  };
};

let cachedData: HomeData | null = null;
let loadingData: Promise<HomeData> | null = null;
let refreshRequired = false;
const staleHomeDataKey = "findhafi:home-data-stale";

function hasPersistedRefreshRequest() {
  return typeof window !== "undefined" && window.sessionStorage.getItem(staleHomeDataKey) === "true";
}

function markHomeDataFresh() {
  refreshRequired = false;
  if (typeof window !== "undefined") window.sessionStorage.removeItem(staleHomeDataKey);
}

// Call this after administrators change shared home content. The next home
// load uses a cache-busting request, even after client-side navigation.
export function invalidateHomeData() {
  cachedData = null;
  loadingData = null;
  refreshRequired = true;
  if (typeof window !== "undefined") window.sessionStorage.setItem(staleHomeDataKey, "true");
}

export async function loadHomeData({ fresh = false }: { fresh?: boolean } = {}): Promise<HomeData> {
  const shouldRefresh = fresh || refreshRequired || hasPersistedRefreshRequest();
  if (!shouldRefresh && cachedData) return cachedData;
  if (!shouldRefresh && loadingData) return loadingData;

  // Version the URL so previously cached shorter banner lists are not reused.
  const request = fetch(`/api/home?content=side15${shouldRefresh ? `&refresh=${Date.now()}` : ""}`, shouldRefresh ? { cache: "no-store" } : undefined)
    .then(async (response) => {
      if (!response.ok) throw new Error("Home content is unavailable.");
      return response.json() as Promise<HomeData>;
    })
    .then((data) => {
      cachedData = data;
      markHomeDataFresh();
      return data;
    });

  if (!shouldRefresh) loadingData = request;
  try {
    return await request;
  } finally {
    if (!shouldRefresh) loadingData = null;
  }
}
