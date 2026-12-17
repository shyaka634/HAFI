import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

const sql = neon(process.env.DATABASE_URL);
await sql`
  CREATE TABLE IF NOT EXISTS "LegalDocument" (
    "document" text PRIMARY KEY,
    "content" text NOT NULL,
    "effectiveDate" text NOT NULL,
    "version" text NOT NULL,
    "createdAt" timestamp NOT NULL DEFAULT now(),
    "updatedAt" timestamp NOT NULL DEFAULT now(),
    CONSTRAINT "LegalDocument_document_check" CHECK ("document" IN ('privacy', 'terms'))
  )
`;
console.log("Legal document storage is ready.");
