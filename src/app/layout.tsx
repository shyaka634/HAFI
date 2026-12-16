import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";
import { PwaRegister } from "@/components/pwa-register";
import { LocaleProvider } from "@/providers/locale-provider";
import { SessionProvider } from "@/providers/session-provider";

export const metadata: Metadata = {
  title: "FindHafi | Trusted services near you",
  description: "Search verified hospitals, pharmacies, restaurants and local services across Rwanda.",
  applicationName: "FindHafi",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "FindHafi" },
};

const googleAnalyticsId = process.env.NEXT_PUBLIC_GA_ID ?? (process.env.NODE_ENV === "production" ? "G-QTH7CCSVV2" : undefined);

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className="flex min-h-screen flex-col"><LocaleProvider><SessionProvider><PwaRegister /><AppShell>{children}</AppShell></SessionProvider></LocaleProvider></body>{googleAnalyticsId ? <><Script src={`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`} strategy="afterInteractive" /><Script id="google-analytics" strategy="afterInteractive">{`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${googleAnalyticsId}');`}</Script></> : null}</html>;
}
