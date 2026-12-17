"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SERVICE_CATEGORIES, type ServiceCategory } from "@/lib/types";
import { categoryLabel } from "@/features/services/service-category-copy";
import { useAppSession } from "@/providers/session-provider";
import "./submit-design.css";

const initialForm = {
  type: "CREATE" as "CREATE" | "LOCATION_CHANGE",
  targetServiceId: "",
  name: "",
  category: "HOSPITAL" as ServiceCategory,
  district: "",
  sector: "",
  address: "",
  phone: "",
  about: "",
  latitude: "",
  longitude: "",
  notes: "",
};

const MAX_PLACE_PHOTO_BYTES = 2 * 1024 * 1024;
const ACCEPTED_PLACE_PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

type ExistingService = {
  id: string;
  name: string;
  category: ServiceCategory;
  district: string;
  sector: string | null;
  address: string | null;
};

type CategoryOption = { value: string; name: string };

export default function SubmitServicePage() {
  const { user, isLoading } = useAppSession();
  const [form, setForm] = useState(initialForm);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [photoName, setPhotoName] = useState("");
  const [photoInputKey, setPhotoInputKey] = useState(0);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState("");
  const [categories, setCategories] = useState<CategoryOption[]>(() => SERVICE_CATEGORIES.map((value) => ({ value, name: categoryLabel(value, "en") })));
  const [serviceMatches, setServiceMatches] = useState<ExistingService[]>([]);
  const [searchingServices, setSearchingServices] = useState(false);

  useEffect(() => {
    if (user?.district) setForm((value) => ({ ...value, district: user.district! }));
  }, [user]);

  useEffect(() => {
    fetch("/api/categories?details=true")
      .then((response) => response.ok ? response.json() : null)
      .then((data: { categories?: CategoryOption[] } | null) => {
        if (data?.categories?.length) setCategories(data.categories);
      })
      .catch(() => {});
  }, []);

  useEffect(() => () => {
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
  }, [photoPreviewUrl]);

  useEffect(() => {
    const searchTerm = form.name.trim();
    if (form.type !== "LOCATION_CHANGE" || form.targetServiceId || searchTerm.length < 2 || !form.district) {
      setServiceMatches([]);
      setSearchingServices(false);
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setSearchingServices(true);
      try {
        const parameters = new URLSearchParams({ name: searchTerm, district: form.district, category: form.category });
        parameters.set("trackViews", "false");
        const response = await fetch(`/api/services?${parameters}`, { signal: controller.signal });
        const matches = response.ok ? await response.json() as ExistingService[] : [];
        setServiceMatches(matches);
      } catch (reason) {
        if (!(reason instanceof DOMException && reason.name === "AbortError")) setServiceMatches([]);
      } finally {
        if (!controller.signal.aborted) setSearchingServices(false);
      }
    }, 250);

    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [form.category, form.district, form.name, form.targetServiceId, form.type]);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function changeUpdateType(type: "CREATE" | "LOCATION_CHANGE") {
    setForm((current) => ({ ...current, type, targetServiceId: "", name: type === "LOCATION_CHANGE" ? "" : current.name }));
    setServiceMatches([]);
  }

  function changeCategory(category: ServiceCategory) {
    setForm((current) => ({ ...current, category, targetServiceId: "" }));
    setServiceMatches([]);
  }

  function changeServiceName(name: string) {
    setForm((current) => ({ ...current, name, targetServiceId: current.type === "LOCATION_CHANGE" ? "" : current.targetServiceId }));
  }

  function chooseExistingService(service: ExistingService) {
    setForm((current) => ({ ...current, targetServiceId: service.id, name: service.name, category: service.category }));
    setServiceMatches([]);
  }

  function useCurrentLocation() {
    setError("");

    if (!navigator.geolocation) {
      setError("Your browser does not support location access.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((current) => ({
          ...current,
          latitude: String(position.coords.latitude),
          longitude: String(position.coords.longitude),
        }));
      },
      () => setError("We could not get your location. Check your browser permission and try again."),
    );
  }

  function clearSelectedPhoto() {
    setPhotoName("");
    setPhotoFile(null);
    setPhotoPreviewUrl("");
  }

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setError("");
    clearSelectedPhoto();

    if (!file) {
      return;
    }

    if (!ACCEPTED_PLACE_PHOTO_TYPES.includes(file.type)) {
      event.target.value = "";
      setError("Choose a PNG, JPEG, WebP, or GIF image.");
      return;
    }

    if (file.size > MAX_PLACE_PHOTO_BYTES) {
      event.target.value = "";
      setError("Choose an image smaller than 2 MB.");
      return;
    }

    setPhotoName(file.name);
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      if (form.type === "LOCATION_CHANGE" && !form.targetServiceId) {
        setError("Enter the service name, then select the official service from the results.");
        return;
      }
      let photoUrl = "";
      if (photoFile) {
        const media = new FormData();
        media.set("kind", "service");
        media.set("file", photoFile);
        const uploadResponse = await fetch("/api/media/upload", { method: "POST", body: media });
        const upload = await uploadResponse.json().catch(() => null);
        if (uploadResponse.ok && typeof upload?.url === "string") photoUrl = upload.url;
        else {
          setError(upload?.code === "MEDIA_STORAGE_NOT_CONFIGURED" ? "Cloudinary must be configured before place photos can be submitted." : upload?.error ?? "Your place photo could not be uploaded. Please try again.");
          return;
        }
      }
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          photoUrl: photoUrl || undefined,
          latitude: Number(form.latitude),
          longitude: Number(form.longitude),
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Your update could not be submitted.");
        return;
      }

      setNotice("Your update is waiting for your province manager's review.");
      setForm({ ...initialForm, district: user?.district ?? "" });
      clearSelectedPhoto();
      setPhotoInputKey((current) => current + 1);
    } catch {
      setError("Your update could not be submitted. Please check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  if (isLoading) {
    return <div className="mx-auto max-w-3xl px-4 py-24 text-center text-slate-500">Checking your access…</div>;
  }

  if (!user || user.role !== "AGENT") {
    return <AccessMessage text="Only an assigned district agent can submit service updates." />;
  }

  return (
    <div className="hafi-submit">
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="hafi-submit-heading max-w-xl">
        <h1 className="mt-5 text-3xl font-extrabold text-ink">Submit a service update</h1>
        <p className="mt-2 text-slate-500">
          New locations and corrections are reviewed by the manager for your province before publication.
        </p>
      </div>

      <Card className="mt-8 p-5 sm:p-7">
        <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
          <Field label="Update type">
            <select value={form.type} onChange={(event) => changeUpdateType(event.target.value as "CREATE" | "LOCATION_CHANGE")} className="h-11 w-full rounded-xl border bg-white px-3 text-sm">
              <option value="CREATE">New service</option>
              <option value="LOCATION_CHANGE">Location change</option>
            </select>
          </Field>
          <Field label="Service category">
            <select value={form.category} onChange={(event) => changeCategory(event.target.value as ServiceCategory)} className="h-11 w-full rounded-xl border bg-white px-3 text-sm">
              {categories.map((category) => <option key={category.value} value={category.value}>{category.name || categoryLabel(category.value, "en")}</option>)}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Service name">
              <Input required value={form.name} onChange={(event) => changeServiceName(event.target.value)} placeholder={form.type === "LOCATION_CHANGE" ? "Start typing the official service name" : "e.g. Kigali Community Pharmacy"} />
            </Field>
            {form.type === "LOCATION_CHANGE" ? <ServiceNamePicker matches={serviceMatches} name={form.name} onChoose={chooseExistingService} selected={Boolean(form.targetServiceId)} searching={searchingServices} /> : null}
          </div>
          <Field label="District"><Input required disabled value={form.district} /></Field>
          <Field label="Sector"><Input value={form.sector} onChange={(event) => update("sector", event.target.value)} placeholder="e.g. Kacyiru" /></Field>
          <div className="sm:col-span-2">
            <Field label="Street address"><Input value={form.address} onChange={(event) => update("address", event.target.value)} placeholder="Street, landmark or neighborhood" /></Field>
          </div>
          <Field label="Phone number"><Input value={form.phone} onChange={(event) => update("phone", event.target.value)} placeholder="+250 7…" /></Field>
          <div className="flex items-end">
            <Button type="button" variant="secondary" onClick={useCurrentLocation}>Use current GPS location</Button>
          </div>
          <div className="sm:col-span-2">
            <Field label="About this service">
              <textarea maxLength={1000} value={form.about} onChange={(event) => update("about", event.target.value)} className="min-h-28 w-full rounded-xl border bg-white p-3 text-sm outline-none focus:border-forest-500 focus:ring-4 focus:ring-forest-50" placeholder="Describe the service, what it offers, and anything visitors should know." />
              <span className="mt-1 block text-xs text-slate-500">Optional. This description will appear publicly on the service card after approval.</span>
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label={form.type === "CREATE" ? "Place photo" : "Updated place photo (optional)"}>
              <span className="mb-2 flex items-center gap-2 text-xs text-slate-500"><ImagePlus className="h-4 w-4 text-forest-700" />Add a clear photo of the building, sign, entrance, or place.</span>
              <input accept="image/png,image/jpeg,image/webp,image/gif" className="block w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-forest-50 file:px-3 file:py-1.5 file:text-sm file:font-bold file:text-forest-700 hover:file:bg-forest-100" key={photoInputKey} onChange={choosePhoto} required={form.type === "CREATE"} type="file" />
              <span className="mt-1 block text-xs text-slate-500">PNG, JPEG, WebP, or GIF. Maximum 2 MB. Uploaded securely to Cloudinary; Base64 photos are not accepted.{photoName ? ` Selected: ${photoName}` : ""}</span>
              {photoPreviewUrl ? <img alt="Selected place" className="mt-3 h-40 w-full rounded-xl border border-slate-200 object-cover sm:max-w-sm" src={photoPreviewUrl} /> : null}
            </Field>
          </div>
          <Field label="Latitude"><Input required type="number" step="any" value={form.latitude} onChange={(event) => update("latitude", event.target.value)} /></Field>
          <Field label="Longitude"><Input required type="number" step="any" value={form.longitude} onChange={(event) => update("longitude", event.target.value)} /></Field>
          <div className="sm:col-span-2">
            <Field label="Notes for the manager">
              <textarea value={form.notes} onChange={(event) => update("notes", event.target.value)} className="min-h-28 w-full rounded-xl border bg-white p-3 text-sm outline-none focus:border-forest-500 focus:ring-4 focus:ring-forest-50" placeholder="What changed? Add anything that helps the reviewer." />
            </Field>
          </div>
          {error && <p className="sm:col-span-2 text-sm font-bold text-red-600">{error}</p>}
          {notice && <p className="sm:col-span-2 text-sm font-bold text-forest-700">{notice}</p>}
          <div className="sm:col-span-2"><Button type="submit" disabled={saving}>{saving ? "Sending…" : "Submit for review"}</Button></div>
        </form>
      </Card>
    </div>
    </div>
  );
}

function ServiceNamePicker({ matches, name, onChoose, selected, searching }: { matches: ExistingService[]; name: string; onChoose: (service: ExistingService) => void; selected: boolean; searching: boolean }) {
  const hasSearchTerm = name.trim().length >= 2;
  if (selected) return <p className="mt-2 text-xs font-bold text-forest-700">Official service selected. Edit the name to choose a different service.</p>;
  if (!hasSearchTerm) return <p className="mt-2 text-xs text-slate-500">Enter at least two letters, then choose the matching official service.</p>;
  if (searching) return <p className="mt-2 text-xs text-slate-500">Searching official services…</p>;
  if (!matches.length) return <p className="mt-2 text-xs font-medium text-amber-700">No official service with that name was found in your district and category.</p>;

  return <div aria-label="Official service matches" className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white" role="listbox">
    {matches.map((service) => <button aria-selected="false" className="block w-full border-b border-slate-100 px-4 py-3 text-left last:border-b-0 hover:bg-forest-50 focus:bg-forest-50 focus:outline-none" key={service.id} onClick={() => onChoose(service)} role="option" type="button">
      <span className="block text-sm font-bold text-ink">{service.name}</span>
      <span className="mt-0.5 block text-xs text-slate-500">{[service.sector, service.address, service.district].filter(Boolean).join(" · ")}</span>
    </button>)}
  </div>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-sm font-bold text-slate-700">{label}</span>{children}</label>;
}

function AccessMessage({ text }: { text: string }) {
  return <div className="mx-auto max-w-md px-4 py-24 text-center"><h1 className="text-2xl font-extrabold text-ink">Access unavailable</h1><p className="mt-3 text-slate-500">{text}</p></div>;
}

