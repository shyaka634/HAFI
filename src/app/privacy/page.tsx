import type { Metadata } from "next";
import { LegalDocumentPage } from "@/components/legal/legal-document-page";
import { getLegalDocument } from "@/lib/legal-documents";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy | FindHafi",
  description: "How FindHafi handles personal information.",
};

export default async function PrivacyPage() {
  return <LegalDocumentPage document={await getLegalDocument("privacy")} />;
}
