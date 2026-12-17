import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

const sql = neon(process.env.DATABASE_URL);
await sql`ALTER TABLE "ServiceSubmission" ADD COLUMN IF NOT EXISTS "publishedServiceId" text`;
await sql`ALTER TABLE "ServiceSubmission" ADD COLUMN IF NOT EXISTS "lastSuperAdminUpdatedBy" text`;
await sql`ALTER TABLE "ServiceSubmission" ADD COLUMN IF NOT EXISTS "lastSuperAdminUpdatedAt" timestamp`;
await sql`ALTER TABLE "ServiceSubmission" ADD COLUMN IF NOT EXISTS "lastSuperAdminUpdateNote" text`;
await sql`CREATE INDEX IF NOT EXISTS "ServiceSubmission_publishedServiceId_idx" ON "ServiceSubmission" ("publishedServiceId")`;
await sql`CREATE INDEX IF NOT EXISTS "ServiceSubmission_lastSuperAdminUpdatedAt_idx" ON "ServiceSubmission" ("lastSuperAdminUpdatedAt")`;

// Location-change submissions already identify their published service. Keep
// that link for edits made after this upgrade. Old CREATE submissions remain
// safely unlinked unless the application can identify them unambiguously.
await sql`
  UPDATE "ServiceSubmission"
  SET "publishedServiceId" = "targetServiceId"
  WHERE "status" = 'APPROVED'
    AND "publishedServiceId" IS NULL
    AND "targetServiceId" IS NOT NULL
`;

console.log("Super administrator submission updates are ready.");
