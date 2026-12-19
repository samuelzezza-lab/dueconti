import "./globals.css";
import type { Metadata } from "next";

const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.SANITA360_PRODUCTION_URL;
const metadataBase = new URL(configuredAppUrl || "https://sanita360.example");

export const metadata: Metadata = {
  metadataBase,
  title: "Sanità360 — Piattaforma di lavoro con intelligenza artificiale per professionisti sanitari",
  description: "Documenti AI, controllo pratiche, traduzione sanitaria, agenda e comunicazioni con i pazienti in un unico spazio di lavoro.",
  applicationName: "Sanità360",
  // The authenticated healthcare workspace stays out of search until a public
  // marketing site and its privacy/legal pages are intentionally released.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
