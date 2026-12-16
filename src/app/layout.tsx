import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: "Sanità360 — Assistente digitale per studi medici e fisioterapici",
  description: "Sanità360 è un progetto in sviluppo per semplificare documenti, pratiche, traduzioni e agenda negli studi sanitari.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
