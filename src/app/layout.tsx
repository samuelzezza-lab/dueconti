import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://prezzospesa.it"),
  title: "Sanità360 — Piattaforma di lavoro con intelligenza artificiale per professionisti sanitari",
  description: "Documenti AI, controllo pratiche, traduzione sanitaria, agenda e comunicazioni con i pazienti in un unico spazio di lavoro.",
  applicationName: "Sanità360",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
