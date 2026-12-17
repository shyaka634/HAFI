"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink, FileText, Save, ShieldCheck } from "lucide-react";
import { AccessLoading } from "@/components/access-loading";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { LegalDocument, LegalDocumentKey } from "@/lib/legal-documents";
import { useAppSession } from "@/providers/session-provider";

const documentOptions: { document: LegalDocumentKey; label: string; href: string }[] = [
  { document: "privacy", label: "Privacy Policy", href: "/privacy" },
  { document: "terms", label: "Terms and Conditions", href: "/terms" },
];

export default function AdminLegalDocumentsPage() {
  const { user, isLoading: checkingAccess } = useAppSession();
  const [selected, setSelected] = useState<LegalDocumentKey>("privacy");
  const [documents, setDocuments] = useState<Partial<Record<LegalDocumentKey, LegalDocument>>>({});
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.role !== "SUPER_ADMIN") return;
    void loadDocuments();
  }, [user]);

  async function loadDocuments() {
    setLoading(true);
    setNotice("");
    try {
      const results = await Promise.all(documentOptions.map(async ({ document }) => {
        const response = await fetch(`/api/legal/${document}`, { cache: "no-store" });
        const value = await response.json().catch(() => null) as LegalDocument | { error?: string } | null;
        if (!response.ok || !value || !("content" in value)) throw new Error("The legal documents could not be loaded.");
        return value;
      }));
      setDocuments(Object.fromEntries(results.map((value) => [value.document, value])) as Partial<Record<LegalDocumentKey, LegalDocument>>);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The legal documents could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  function updateSelected(update: Partial<LegalDocument>) {
    setDocuments((current) => current[selected] ? { ...current, [selected]: { ...current[selected]!, ...update } } : current);
  }

  async function save() {
    const current = documents[selected];
    if (!current) return;
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch(`/api/legal/${selected}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: current.content, effectiveDate: current.effectiveDate, version: current.version }),
      });
      const result = await response.json().catch(() => null) as LegalDocument | { error?: string } | null;
      if (!response.ok || !result || !("content" in result)) {
        setNotice(result && "error" in result ? result.error ?? "The document could not be saved." : "The document could not be saved.");
        return;
      }
      setDocuments((existing) => ({ ...existing, [selected]: result }));
      setNotice(`${current.title} updated. The public page now shows this version.`);
    } catch {
      setNotice("The document could not be saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  if (checkingAccess) return <AccessLoading />;
  if (user?.role !== "SUPER_ADMIN") return <main className="mx-auto max-w-md px-4 py-24 text-center"><h1 className="text-2xl font-extrabold text-ink">Access unavailable</h1><p className="mt-3 text-slate-500">Only a super administrator can manage legal documents.</p></main>;

  const current = documents[selected];
  const currentOption = documentOptions.find((option) => option.document === selected)!;

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link className="inline-flex items-center gap-2 text-sm font-bold text-forest-700 hover:text-forest-900" href="/dashboard/admin"><ArrowLeft className="h-4 w-4" />Back to report</Link>
      <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div><span className="grid h-12 w-12 place-items-center rounded-2xl bg-forest-50 text-forest-700"><ShieldCheck className="h-6 w-6" /></span><h1 className="mt-5 text-3xl font-extrabold text-ink">Manage legal documents</h1><p className="mt-2 max-w-2xl text-slate-500">Only super administrators can publish changes to the Privacy Policy and Terms and Conditions.</p></div>
        <Link className="inline-flex items-center gap-2 self-start text-sm font-bold text-forest-700 hover:text-forest-900" href={currentOption.href} target="_blank"><ExternalLink className="h-4 w-4" />View public page</Link>
      </div>

      <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Legal documents">
        {documentOptions.map((option) => <Button aria-selected={selected === option.document} key={option.document} onClick={() => { setSelected(option.document); setNotice(""); }} role="tab" type="button" variant={selected === option.document ? "primary" : "secondary"}><FileText className="h-4 w-4" />{option.label}</Button>)}
      </div>

      <Card className="mt-5 p-5 sm:p-6">
        {loading ? <p className="text-sm text-slate-500">Loading document…</p> : current ? <form className="space-y-5" onSubmit={(event) => { event.preventDefault(); void save(); }}>
          <div><h2 className="text-xl font-extrabold text-ink">{current.title}</h2><p className="mt-1 text-sm text-slate-500">Use the supplied content as the starting point. Changes publish to the public page when saved.</p></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-bold text-slate-700">Effective date<Input className="mt-1.5 h-11 text-base" maxLength={80} onChange={(event) => updateSelected({ effectiveDate: event.target.value })} required value={current.effectiveDate} /></label>
            <label className="block text-sm font-bold text-slate-700">Version<Input className="mt-1.5 h-11 text-base" maxLength={40} onChange={(event) => updateSelected({ version: event.target.value })} required value={current.version} /></label>
          </div>
          <label className="block text-sm font-bold text-slate-700">Document content<textarea className="mt-1.5 min-h-[520px] w-full rounded-xl border-2 border-slate-200 bg-white p-3 font-mono text-sm leading-6 text-ink outline-none focus:border-forest-500 focus:ring-4 focus:ring-forest-50" maxLength={40_000} onChange={(event) => updateSelected({ content: event.target.value })} required value={current.content} /></label>
          <p className="text-xs leading-5 text-slate-500">Formatting: start a section with <code>## </code>, a subheading with <code>### </code>, a bullet with <code>- </code>, and an important note with <code>&gt; </code>. Separate paragraphs with a blank line. {current.content.length.toLocaleString()} / 40,000 characters.</p>
          <Button disabled={saving} type="submit"><Save className="h-4 w-4" />{saving ? "Saving…" : "Save and publish"}</Button>
        </form> : <p className="text-sm text-slate-500">The document could not be loaded.</p>}
        {notice ? <p className="mt-5 text-sm font-bold text-forest-700" role="status">{notice}</p> : null}
      </Card>
    </main>
  );
}
