import { and, desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { listServiceCategoryDetails } from "@/features/services/service-categories";
import { db } from "@/lib/db";
import { discoveries, serviceCategoryViews } from "@/lib/db/schema";
import { publicDiscovery } from "@/lib/public-discovery";
import { enforceRateLimit } from "@/lib/rate-limit";

const discoveryFields = {
  id: discoveries.id,
  title: discoveries.title,
  description: discoveries.description,
  imageBase64: discoveries.imageBase64,
  link: discoveries.link,
  placement: discoveries.placement,
  updatedAt: discoveries.updatedAt,
};

async function publishedDiscoveries(placement: "TOP" | "TOP_SECONDARY" | "SIDE", limit: number) {
  const rows = await db
    .select(discoveryFields)
    .from(discoveries)
    .where(and(eq(discoveries.published, true), eq(discoveries.placement, placement)))
    .orderBy(desc(discoveries.createdAt))
    .limit(limit);

  return rows.map(publicDiscovery);
}

// The public landing page needs these pieces together. Returning one compact,
// cacheable response avoids four client requests and four Redis rate-limit
// checks on every first visit.
export async function GET(request: NextRequest) {
  const limited = await enforceRateLimit(request, "public");
  if (limited) return limited;

  try {
    const [categoryDetails, categoryViewRows, top, topSecondary, side] = await Promise.all([
      listServiceCategoryDetails(),
      db.select({ category: serviceCategoryViews.category, viewCount: serviceCategoryViews.viewCount }).from(serviceCategoryViews),
      publishedDiscoveries("TOP", 1),
      publishedDiscoveries("TOP_SECONDARY", 6),
      // Fetch one extra item to know whether the directory has more to show.
      publishedDiscoveries("SIDE", 16),
    ]);
    return NextResponse.json(
      {
        categories: categoryDetails.map((category) => category.value),
        categoryNames: Object.fromEntries(categoryDetails.map((category) => [category.value, category.name])),
        categoryDescriptions: Object.fromEntries(categoryDetails.map((category) => [category.value, category.description])),
        categoryViews: Object.fromEntries(categoryViewRows.map((category) => [category.category, category.viewCount])),
        discoveries: { top, topSecondary, side: side.slice(0, 15), sideHasMore: side.length > 15 },
      },
      // View totals should not remain behind a CDN cache after someone opens a
      // category, while the browser still keeps this response for its session.
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Home content could not be loaded." }, { status: 503 });
  }
}
