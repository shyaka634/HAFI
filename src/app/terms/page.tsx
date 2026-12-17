import type { Metadata } from "next";
import { LegalDocumentPage } from "@/components/legal/legal-document-page";
import { getLegalDocument } from "@/lib/legal-documents";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms and Conditions | FindHafi",
  description: "Terms governing the use of FindHafi.",
};

export default async function TermsPage() {
  return <LegalDocumentPage document={await getLegalDocument("terms")} />;
}
