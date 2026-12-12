import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://prezzospesa.it"),
  title: { default: "ClinicPulse — Istruzioni mediche chiare", template: "%s | ClinicPulse" },
  description: "Dai fogli cartacei a un piano operativo chiaro, verificato dal medico e facile da seguire.",
  applicationName: "ClinicPulse",
  openGraph: { type: "website", locale: "it_IT", siteName: "ClinicPulse", title: "ClinicPulse — Istruzioni mediche chiare", description: "Meno dubbi per i pazienti. Meno telefonate per lo studio." },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
