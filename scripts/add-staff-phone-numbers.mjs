import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

const sql = neon(process.env.DATABASE_URL);
await sql`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "phone" text`;
console.log("Staff telephone-number storage is ready.");
