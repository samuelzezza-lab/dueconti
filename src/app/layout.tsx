import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://prezzospesa.it"),
  title: { default: "PrezzoSpesa — Risparmia e organizza la vita di ogni giorno", template: "%s | PrezzoSpesa" },
  description: "Offerte, spesa, cucina, quiz universitari, casa e attività: gli strumenti utili per organizzare meglio la vita di ogni giorno.",
  applicationName: "PrezzoSpesa",
  openGraph: { type: "website", locale: "it_IT", siteName: "PrezzoSpesa", title: "PrezzoSpesa — La vita di ogni giorno, più semplice", description: "Risparmia, organizza la casa, cucina e scopri cosa fare nella tua città." },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="it"><body>{children}</body></html>; }
