import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLogs, legalDocuments } from "@/lib/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { getLegalDocument, isLegalDocumentKey } from "@/lib/legal-documents";
import { isSuperAdmin } from "@/lib/permissions";
import { createId } from "@/lib/utils";
import { enforceRateLimit } from "@/lib/rate-limit";

const legalDocumentUpdateSchema = z.object({
  content: z.string().trim().min(100, "Enter the complete document content.").max(40_000, "Use 40,000 characters or fewer."),
  effectiveDate: z.string().trim().min(4, "Enter an effective date.").max(80, "Use an effective date of 80 characters or fewer."),
  version: z.string().trim().min(1, "Enter a version.").max(40, "Use a version of 40 characters or fewer."),
});

function documentFromParams(value: string) {
  return isLegalDocumentKey(value) ? value : null;
}

export async function GET(request: NextRequest, { params }: { params: { document: string } }) {
  const limited = await enforceRateLimit(request, "public");
  if (limited) return limited;
  const document = documentFromParams(params.document);
  if (!document) return NextResponse.json({ error: "Legal document not found." }, { status: 404 });
  return NextResponse.json(await getLegalDocument(document), { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: NextRequest, { params }: { params: { document: string } }) {
  const limited = await enforceRateLimit(request, "admin");
  if (limited) return limited;
  const user = await getCurrentUser();
  if (!isSuperAdmin(user)) return NextResponse.json({ error: "Super administrator access required." }, { status: 403 });

  const document = documentFromParams(params.document);
  if (!document) return NextResponse.json({ error: "Legal document not found." }, { status: 404 });
  const parsed = legalDocumentUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Enter a valid legal document." }, { status: 400 });

  const data = parsed.data;
  try {
    await db.insert(legalDocuments).values({
      document,
      content: data.content,
      effectiveDate: data.effectiveDate,
      version: data.version,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).onConflictDoUpdate({
      target: legalDocuments.document,
      set: { content: data.content, effectiveDate: data.effectiveDate, version: data.version, updatedAt: new Date() },
    });
    await db.insert(auditLogs).values({
      id: createId(),
      actorId: user!.id,
      action: "LEGAL_DOCUMENT_UPDATED",
      entityType: "LegalDocument",
      entityId: document,
      details: { effectiveDate: data.effectiveDate, version: data.version },
    });
  } catch {
    return NextResponse.json({ error: "Legal document storage is not ready. Run the legal document database setup, then try again." }, { status: 503 });
  }

  revalidatePath(document === "privacy" ? "/privacy" : "/terms");
  return NextResponse.json(await getLegalDocument(document));
}
