"use client";

import Link from "next/link";
import { Phone, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { useLocale } from "@/providers/locale-provider";

const services = [
  "Business Consulting & Feasibility Studies",
  "ISO & RS Certification Consulting",
  "Tax Advisory & Compliance",
  "Commercial Brokerage",
  "Data Analytics & M&E",
  "Workplace Digital Skills Training",
  "Location & Listing Management",
  "Advertising Space & Placements",
];

export function SiteFooter() {
  const { t } = useLocale();

  return (
    <footer className="mt-auto border-t bg-white">
      <div className="mx-auto grid max-w-7xl gap-7 px-4 py-8 text-sm sm:px-6 lg:grid-cols-[minmax(170px,.9fr)_minmax(330px,2.2fr)_minmax(140px,.75fr)_minmax(180px,1fr)] lg:items-start lg:px-8">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-white shadow-sm"><BrandMark className="h-6 w-6" /></span>
          <div><p className="font-bold text-ink">{t("footerTitle")}</p><p className="text-xs text-slate-500">{t("footerTagline")}</p></div>
        </div>

        <div>
          <p className="font-extrabold text-ink">Our Services</p>
          <ul className="mt-3 grid gap-x-6 gap-y-2 text-slate-500 sm:grid-cols-2">
            {services.map((service) => <li className="flex items-start gap-2" key={service}><span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-forest-600" />{service}</li>)}
          </ul>
        </div>

        <div>
          <p className="font-extrabold text-ink">Contact us</p>
          <div className="mt-2 flex flex-col items-start gap-1.5">
            <a className="inline-flex items-center gap-2 font-semibold text-slate-600 transition hover:text-forest-700" href="tel:+250788684086"><Phone className="h-3.5 w-3.5 text-forest-600" />+250 788 684 086</a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-slate-500 lg:justify-end">
          <Link className="hover:text-forest-700" href="/discoveries">{t("discoveries")}</Link>
          <Link className="hover:text-forest-700" href="/terms">Terms &amp; Conditions</Link>
          <Link className="hover:text-forest-700" href="/privacy">Privacy Policy</Link>
          <span className="inline-flex items-center gap-1"><ShieldCheck className="h-4 w-4 text-forest-600" /> {t("verifiedCommunityData")}</span>
          <span className="w-full text-xs text-slate-400 lg:text-right">{"©"} {new Date().getFullYear()} FindHafi. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
