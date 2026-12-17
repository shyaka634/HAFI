import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

const sql = neon(process.env.DATABASE_URL);
await sql`
  ALTER TABLE "Service"
  ADD COLUMN IF NOT EXISTS "viewCount" integer NOT NULL DEFAULT 0
`;
await sql`
  CREATE TABLE IF NOT EXISTS "ServiceCategoryView" (
    "category" text PRIMARY KEY,
    "viewCount" integer NOT NULL DEFAULT 0,
    "updatedAt" timestamp NOT NULL DEFAULT now()
  )
`;
console.log("Service and category view counters are ready.");
