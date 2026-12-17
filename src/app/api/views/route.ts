import { inArray, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { listServiceCategories } from "@/features/services/service-categories";
import { db } from "@/lib/db";
import { serviceCategoryViews, services } from "@/lib/db/schema";
import { enforceRateLimit } from "@/lib/rate-limit";

const viewSchema = z.object({
  categories: z.array(z.string().trim().min(1).max(50)).max(5).optional().default([]),
  services: z.array(z.string().trim().min(1).max(200)).max(60).optional().default([]),
});

export async function POST(request: NextRequest) {
  const limited = await enforceRateLimit(request, "public");
  if (limited) return limited;
  const parsed = viewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid view request." }, { status: 400 });

  const serviceIds = Array.from(new Set(parsed.data.services));
  const requestedCategories = Array.from(new Set(parsed.data.categories));
  const validCategoryValues = requestedCategories.length ? await listServiceCategories() : [];
  const categories = requestedCategories.filter((category) => validCategoryValues.includes(category));

  const [updatedServices, categoryUpdates] = await Promise.all([
    serviceIds.length
      ? db.update(services).set({ viewCount: sql`${services.viewCount} + 1` }).where(inArray(services.id, serviceIds)).returning({ id: services.id, viewCount: services.viewCount })
      : Promise.resolve([] as { id: string; viewCount: number }[]),
    Promise.all(categories.map((category) => db.insert(serviceCategoryViews).values({ category, viewCount: 1, updatedAt: new Date() }).onConflictDoUpdate({
      target: serviceCategoryViews.category,
      set: { viewCount: sql`${serviceCategoryViews.viewCount} + 1`, updatedAt: new Date() },
    }).returning({ category: serviceCategoryViews.category, viewCount: serviceCategoryViews.viewCount }))),
  ]);

  const categoryCounts: Record<string, number> = {};
  for (const rows of categoryUpdates) {
    for (const row of rows) categoryCounts[row.category] = row.viewCount;
  }
  return NextResponse.json({
    categories: categoryCounts,
    services: Object.fromEntries(updatedServices.map((service) => [service.id, service.viewCount])),
  }, { headers: { "Cache-Control": "no-store" } });
}
