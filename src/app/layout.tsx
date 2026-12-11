import type { Metadata } from "next";
import "./globals.css";
import BackButton from "@/components/back-button";
import NetworkStatus from "@/components/network-status";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://prezzospesa.it"),
  title: { default: "Samuel — La vita quotidiana, finalmente più semplice", template: "%s | Samuel" },
  description: "Samuel riunisce strumenti pratici per confrontare la spesa, organizzare la casa, gestire le finanze e studiare con più metodo. Inizia gratis, anche senza registrazione.",
  applicationName: "Samuel",
  openGraph: { type: "website", locale: "it_IT", siteName: "Samuel", title: "Samuel — La vita quotidiana, finalmente più semplice", description: "Spesa, casa, finanze e università: strumenti pratici in un unico spazio. Inizia gratis." },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="it"><body><NetworkStatus /><BackButton />{children}</body></html>; }
