"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, ClipboardCheck, ImagePlus, Pencil, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AccessLoading } from "@/components/access-loading";
import { RWANDA_DISTRICTS } from "@/lib/rwanda";
import { SERVICE_CATEGORIES, type SubmissionStatus, type SubmissionType } from "@/lib/types";
import { useAppSession } from "@/providers/session-provider";

type Category = { value: string; name: string };
type Submission = {
  id: string;
  name: string;
  category: string;
  district: string;
  sector: string | null;
  address: string | null;
  phone: string | null;
  about: string | null;
  imageBase64: string | null;
  latitude: number;
  longitude: number;
  notes: string | null;
  type: SubmissionType;
  status: SubmissionStatus;
  targetServiceId: string | null;
  publishedServiceId: string | null;
  createdAt: string;
  submittedByName?: string | null;
  lastSuperAdminUpdatedAt: string | null;
  lastSuperAdminUpdateNote: string | null;
};

const MAX_PLACE_PHOTO_BYTES = 2 * 1024 * 1024;
const ACCEPTED_PLACE_PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export default function VerifyPage() {
  const { user, isLoading: checkingAccess } = useAppSession();
  const [items, setItems] = useState<Submission[]>([]);
  const [categories, setCategories] = useState<Category[]>(() => SERVICE_CATEGORIES.map((value) => ({ value, name: value })));
  const [editing, setEditing] = useState<Submission | null>(null);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const response = await fetch("/api/submissions", { cache: "no-store" });
    const data = await response.json().catch(() => null);
    if (response.ok && Array.isArray(data)) setItems(data);
    else setNotice(data?.error ?? "Submissions could not be loaded.");
  }

  useEffect(() => {
    if (!["PROVINCE_MANAGER", "SUPER_ADMIN"].includes(user?.role ?? "")) return;
    void load();
    fetch("/api/categories?details=true", { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() : null)
      .then((data: { categories?: Category[] } | null) => { if (data?.categories?.length) setCategories(data.categories); })
      .catch(() => {});
  }, [user]);

  async function review(id: string, status: "APPROVED" | "REJECTED") {
    const response = await fetch(`/api/submissions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) return setNotice(data?.error ?? "The submission could not be reviewed.");
    setNotice(status === "APPROVED" ? "Submission approved and published." : "Submission rejected.");
    void load();
  }

  async function saveSuperAdminUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || user?.role !== "SUPER_ADMIN") return;
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setNotice("");
    try {
      let photoUrl = String(form.get("photoUrl") ?? "").trim() || undefined;
      const photoFile = form.get("photoFile");
      if (photoFile instanceof File && photoFile.size > 0) {
        if (!ACCEPTED_PLACE_PHOTO_TYPES.includes(photoFile.type)) throw new Error("Choose a PNG, JPEG, WebP, or GIF image.");
        if (photoFile.size > MAX_PLACE_PHOTO_BYTES) throw new Error("Choose an image smaller than 2 MB.");
        const media = new FormData();
        media.set("kind", "service");
        media.set("file", photoFile);
        const uploadResponse = await fetch("/api/media/upload", { method: "POST", body: media });
        const upload = await uploadResponse.json().catch(() => null);
        if (!uploadResponse.ok || typeof upload?.url !== "string") throw new Error(upload?.error ?? "The place photo could not be uploaded.");
        photoUrl = upload.url;
      }

      const response = await fetch(`/api/submissions/${editing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(form.get("name") ?? ""),
          category: String(form.get("category") ?? ""),
          district: String(form.get("district") ?? ""),
          sector: String(form.get("sector") ?? ""),
          address: String(form.get("address") ?? ""),
          phone: String(form.get("phone") ?? ""),
          about: String(form.get("about") ?? ""),
          photoUrl,
          latitude: Number(form.get("latitude")),
          longitude: Number(form.get("longitude")),
          notes: String(form.get("notes") ?? ""),
          adminNote: String(form.get("adminNote") ?? ""),
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "The service could not be updated.");
      setEditing(null);
      setNotice("Service updated. The submitting agent and province manager are now notified that a super administrator made the change.");
      await load();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The service could not be updated.");
    } finally {
      setSaving(false);
    }
  }

  if (checkingAccess) return <AccessLoading />;
  if (!user || !["PROVINCE_MANAGER", "SUPER_ADMIN"].includes(user.role)) return <Access />;
  const pendingCount = items.filter((item) => item.status === "PENDING").length;

  return <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
    <div className="flex flex-wrap items-end justify-between gap-5">
      <div>
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-forest-50 text-forest-700"><ClipboardCheck className="h-6 w-6" /></span>
        <h1 className="mt-5 text-3xl font-extrabold text-ink">Review service updates</h1>
        <p className="mt-2 text-slate-500">{user.role === "SUPER_ADMIN" ? "Review every submitted service and amend the submitted or published details when needed." : "Only submissions from your province appear in this queue."}</p>
      </div>
      <span className="rounded-full bg-amber-50 px-3 py-1.5 text-sm font-bold text-amber-700">{pendingCount} pending</span>
    </div>
    {notice && <p className="mt-6 rounded-xl border border-forest-100 bg-forest-50 px-4 py-3 text-sm font-bold text-forest-700" role="status">{notice}</p>}

    {editing && <Card className="mt-8 border-forest-200 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-xl font-extrabold text-ink">Update {editing.name}</h2><p className="mt-1 text-sm text-slate-500">Your saved update is applied to this submission and, once approved, its official directory service.</p></div><Button onClick={() => setEditing(null)} size="sm" type="button" variant="ghost"><X className="h-4 w-4" />Cancel</Button></div>
      <form className="mt-6 grid gap-4 sm:grid-cols-2" key={editing.id} onSubmit={saveSuperAdminUpdate}>
        <label className="text-sm font-bold text-slate-700">Service name<Input className="mt-1.5" defaultValue={editing.name} maxLength={120} name="name" required /></label>
        <label className="text-sm font-bold text-slate-700">Category<select className="mt-1.5 h-11 w-full rounded-xl border-2 border-slate-200 bg-white px-3 text-sm text-ink outline-none focus:border-forest-500 focus:ring-4 focus:ring-forest-50" defaultValue={editing.category} name="category">{categories.map((category) => <option key={category.value} value={category.value}>{category.name}</option>)}</select></label>
        <label className="text-sm font-bold text-slate-700">District<select className="mt-1.5 h-11 w-full rounded-xl border-2 border-slate-200 bg-white px-3 text-sm text-ink outline-none focus:border-forest-500 focus:ring-4 focus:ring-forest-50" defaultValue={editing.district} name="district">{RWANDA_DISTRICTS.map((district) => <option key={district}>{district}</option>)}</select></label>
        <label className="text-sm font-bold text-slate-700">Sector<Input className="mt-1.5" defaultValue={editing.sector ?? ""} maxLength={100} name="sector" /></label>
        <label className="text-sm font-bold text-slate-700 sm:col-span-2">Street address<Input className="mt-1.5" defaultValue={editing.address ?? ""} maxLength={240} name="address" /></label>
        <label className="text-sm font-bold text-slate-700">Phone number<Input className="mt-1.5" defaultValue={editing.phone ?? ""} maxLength={30} name="phone" /></label>
        <label className="text-sm font-bold text-slate-700">New public image URL <span className="font-normal text-slate-500">(optional)</span><Input className="mt-1.5" name="photoUrl" placeholder="https://example.com/place.jpg" type="url" /></label>
        <label className="text-sm font-bold text-slate-700 sm:col-span-2"><span className="inline-flex items-center gap-2"><ImagePlus className="h-4 w-4 text-forest-700" />Or upload a new place photo</span><input accept="image/png,image/jpeg,image/webp,image/gif" className="mt-1.5 block w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-forest-50 file:px-3 file:py-1.5 file:text-sm file:font-bold file:text-forest-700 hover:file:bg-forest-100" name="photoFile" type="file" /><span className="mt-1 block text-xs font-normal text-slate-500">PNG, JPEG, WebP, or GIF; maximum 2 MB. Leave both photo fields blank to keep the current photo.</span></label>
        <label className="text-sm font-bold text-slate-700">Latitude<Input className="mt-1.5" defaultValue={editing.latitude} max="-1" min="-2.95" name="latitude" required step="any" type="number" /></label>
        <label className="text-sm font-bold text-slate-700">Longitude<Input className="mt-1.5" defaultValue={editing.longitude} max="30.9" min="28.8" name="longitude" required step="any" type="number" /></label>
        <label className="text-sm font-bold text-slate-700 sm:col-span-2">About this service<textarea className="mt-1.5 min-h-28 w-full rounded-xl border-2 border-slate-200 bg-white p-3 text-sm text-ink outline-none focus:border-forest-500 focus:ring-4 focus:ring-forest-50" defaultValue={editing.about ?? ""} maxLength={1000} name="about" /></label>
        <label className="text-sm font-bold text-slate-700 sm:col-span-2">Notes for the reviewer<textarea className="mt-1.5 min-h-24 w-full rounded-xl border-2 border-slate-200 bg-white p-3 text-sm text-ink outline-none focus:border-forest-500 focus:ring-4 focus:ring-forest-50" defaultValue={editing.notes ?? ""} maxLength={1000} name="notes" /></label>
        <label className="text-sm font-bold text-slate-700 sm:col-span-2">Message for the manager and submitting agent <span className="font-normal text-slate-500">(optional)</span><textarea className="mt-1.5 min-h-24 w-full rounded-xl border-2 border-slate-200 bg-white p-3 text-sm text-ink outline-none focus:border-forest-500 focus:ring-4 focus:ring-forest-50" maxLength={1000} name="adminNote" placeholder="Explain what you changed and why." /></label>
        <div className="sm:col-span-2"><Button disabled={saving} type="submit"><Save className="h-4 w-4" />{saving ? "Saving..." : "Save super administrator update"}</Button></div>
      </form>
    </Card>}

    <div className="mt-8 space-y-4">
      {items.length ? items.map((item) => <Card key={item.id} className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">{item.category}</span>
              <span className="rounded-full bg-lake-50 px-2.5 py-1 text-xs font-bold text-lake-600">{item.type === "CREATE" ? "New service" : "Location change"}</span>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${item.status === "PENDING" ? "bg-amber-50 text-amber-700" : item.status === "APPROVED" ? "bg-forest-50 text-forest-700" : "bg-red-50 text-red-700"}`}>{item.status}</span>
              {item.lastSuperAdminUpdatedAt && <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-bold text-violet-700">Updated by super administrator</span>}
            </div>
            <h2 className="mt-3 text-lg font-extrabold text-ink">{item.name}</h2>
            <p className="mt-1 text-sm text-slate-500">{item.address || item.district} · GPS {item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}</p>
            <p className="mt-2 text-sm font-semibold text-forest-700">Submitted by: {item.submittedByName || "Unknown agent"}</p>
            {item.lastSuperAdminUpdatedAt && <p className="mt-3 max-w-2xl rounded-lg bg-violet-50 px-3 py-2 text-sm leading-6 text-violet-900">A super administrator updated this service on {new Date(item.lastSuperAdminUpdatedAt).toLocaleString()}.{item.lastSuperAdminUpdateNote ? ` ${item.lastSuperAdminUpdateNote}` : ""}</p>}
            {item.notes && <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">{item.notes}</p>}
          </div>
          <time className="text-xs text-slate-400">{new Date(item.createdAt).toLocaleString()}</time>
        </div>
        <div className="mt-5 flex flex-wrap gap-3 border-t pt-4">
          {item.status === "PENDING" && <><Button size="sm" onClick={() => review(item.id, "APPROVED")}><Check className="h-4 w-4" />Approve</Button><Button size="sm" variant="secondary" onClick={() => review(item.id, "REJECTED")}><X className="h-4 w-4" />Reject</Button></>}
          {user.role === "SUPER_ADMIN" && <Button onClick={() => { setEditing(item); setNotice(""); window.scrollTo({ top: 0, behavior: "smooth" }); }} size="sm" type="button" variant="secondary"><Pencil className="h-4 w-4" />Edit service</Button>}
        </div>
      </Card>) : <Card className="p-10 text-center"><p className="font-bold text-ink">Nothing to review right now.</p><p className="mt-2 text-sm text-slate-500">New submissions will appear here automatically.</p></Card>}
    </div>
  </div>;
}

function Access() {
  return <div className="mx-auto max-w-md px-4 py-24 text-center"><h1 className="text-2xl font-extrabold text-ink">Access unavailable</h1><p className="mt-3 text-slate-500">Province managers and super administrators can review submissions.</p></div>;
}
