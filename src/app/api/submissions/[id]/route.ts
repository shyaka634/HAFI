import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { auditLogs, serviceSubmissions, services } from "@/lib/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { canReviewDistrict, isSuperAdmin } from "@/lib/permissions";
import { createId } from "@/lib/utils";
import { reviewSchema, superAdminSubmissionUpdateSchema } from "@/lib/validation";
import { listServiceCategories } from "@/features/services/service-categories";
import { enforceRateLimit } from "@/lib/rate-limit";

async function findPublishedServiceId(submission: typeof serviceSubmissions.$inferSelect) {
  const knownId = submission.publishedServiceId || submission.targetServiceId;
  if (knownId) {
    const [service] = await db.select({ id: services.id }).from(services).where(eq(services.id, knownId)).limit(1);
    return service?.id ?? null;
  }

  // Older approved CREATE submissions did not record the service ID. Link
  // only an exact, unique match; never guess when several records could fit.
  const matches = await db.select({ id: services.id }).from(services).where(and(
    eq(services.name, submission.name),
    eq(services.category, submission.category),
    eq(services.district, submission.district),
  )).limit(2);
  return matches.length === 1 ? matches[0].id : null;
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const limited = await enforceRateLimit(request, "admin");
  if (limited) return limited;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const [submission] = await db.select().from(serviceSubmissions).where(eq(serviceSubmissions.id, params.id)).limit(1);
  if (!submission) return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  if (!canReviewDistrict(user, submission.district)) return NextResponse.json({ error: "This submission is outside your province." }, { status: 403 });
  if (submission.status !== "PENDING") return NextResponse.json({ error: "This submission was already reviewed." }, { status: 409 });
  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose approve or reject." }, { status: 400 });

  let publishedServiceId = submission.publishedServiceId;
  if (parsed.data.status === "APPROVED") {
    // A location correction without an About value should not erase an
    // already-published description. New services can start without one.
    const about = submission.type === "CREATE" || submission.about ? { about: submission.about } : {};
    const serviceData = { name: submission.name, category: submission.category, district: submission.district, sector: submission.sector, address: submission.address, phone: submission.phone, latitude: submission.latitude, longitude: submission.longitude, ...about, updatedAt: new Date() };
    if (submission.type === "LOCATION_CHANGE" && submission.targetServiceId) {
      await db.update(services).set({ ...serviceData, ...(submission.imageBase64 ? { imageBase64: submission.imageBase64 } : {}) }).where(eq(services.id, submission.targetServiceId));
      publishedServiceId = submission.targetServiceId;
    } else {
      publishedServiceId = createId();
      await db.insert(services).values({ id: publishedServiceId, ...serviceData, imageBase64: submission.imageBase64, createdAt: new Date() });
    }
  }
  await db.update(serviceSubmissions).set({ status: parsed.data.status, reviewNote: parsed.data.reviewNote || null, reviewedBy: user.id, reviewedAt: new Date(), publishedServiceId, updatedAt: new Date() }).where(eq(serviceSubmissions.id, submission.id));
  await db.insert(auditLogs).values({ id: createId(), actorId: user.id, action: parsed.data.status === "APPROVED" ? "SUBMISSION_APPROVED" : "SUBMISSION_REJECTED", entityType: "ServiceSubmission", entityId: submission.id, details: { district: submission.district } });
  return NextResponse.json({ ok: true });
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const limited = await enforceRateLimit(request, "admin");
  if (limited) return limited;
  const user = await getCurrentUser();
  if (!isSuperAdmin(user)) return NextResponse.json({ error: "Super administrator access required." }, { status: 403 });
  const [submission] = await db.select().from(serviceSubmissions).where(eq(serviceSubmissions.id, params.id)).limit(1);
  if (!submission) return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  const parsed = superAdminSubmissionUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Enter a valid service update." }, { status: 400 });
  const data = parsed.data;
  const categories = await listServiceCategories();
  if (!categories.includes(data.category)) return NextResponse.json({ error: "Choose a valid service category." }, { status: 400 });

  let publishedServiceId = submission.publishedServiceId;
  if (submission.status === "APPROVED") {
    publishedServiceId = await findPublishedServiceId(submission);
    if (!publishedServiceId) return NextResponse.json({ error: "This older approved submission is not linked to a unique directory service, so its published record cannot be safely updated." }, { status: 409 });
  }

  const now = new Date();
  const submissionUpdate = {
    name: data.name,
    category: data.category as never,
    district: data.district,
    sector: data.sector || null,
    address: data.address || null,
    phone: data.phone || null,
    about: data.about || null,
    ...(data.photoUrl !== undefined ? { imageBase64: data.photoUrl } : {}),
    latitude: data.latitude,
    longitude: data.longitude,
    notes: data.notes || null,
    publishedServiceId,
    lastSuperAdminUpdatedBy: user!.id,
    lastSuperAdminUpdatedAt: now,
    lastSuperAdminUpdateNote: data.adminNote || null,
    updatedAt: now,
  };

  if (publishedServiceId) {
    const serviceUpdate = {
      name: data.name,
      category: data.category as never,
      district: data.district,
      sector: data.sector || null,
      address: data.address || null,
      phone: data.phone || null,
      about: data.about || null,
      ...(data.photoUrl !== undefined ? { imageBase64: data.photoUrl } : {}),
      latitude: data.latitude,
      longitude: data.longitude,
      updatedAt: now,
    };
    const updated = await db.update(services).set(serviceUpdate).where(eq(services.id, publishedServiceId)).returning({ id: services.id });
    if (!updated.length) return NextResponse.json({ error: "The published service could not be found." }, { status: 404 });
  }

  await db.update(serviceSubmissions).set(submissionUpdate).where(eq(serviceSubmissions.id, submission.id));
  await db.insert(auditLogs).values({
    id: createId(),
    actorId: user!.id,
    action: "SUBMISSION_UPDATED_BY_SUPER_ADMIN",
    entityType: "ServiceSubmission",
    entityId: submission.id,
    details: { district: data.district, status: submission.status, publishedServiceId, noteProvided: Boolean(data.adminNote) },
  });
  return NextResponse.json({ ok: true, publishedServiceId });
}
