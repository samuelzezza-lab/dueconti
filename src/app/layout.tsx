import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: "Medora — Strumenti intelligenti per lo studio sanitario",
  description: "Medora riunisce strumenti AI per documenti sanitari, controllo pratiche e comunicazione con i pazienti.",
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
