import type { Metadata } from "next";
import "./globals.css";
import BackButton from "@/components/back-button";
import NetworkStatus from "@/components/network-status";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://prezzospesa.it"),
  title: { default: "Samuel — Strumenti semplici per la vita di ogni giorno", template: "%s | Samuel" },
  description: "Offerte, spesa, cucina, quiz universitari e gestione della casa: gli strumenti utili per organizzare meglio la vita di ogni giorno.",
  applicationName: "Samuel",
  openGraph: { type: "website", locale: "it_IT", siteName: "Samuel", title: "Samuel — La vita di ogni giorno, più semplice", description: "Risparmia, organizza la casa, cucina e studia meglio ogni giorno." },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="it"><body><NetworkStatus /><BackButton />{children}</body></html>; }
