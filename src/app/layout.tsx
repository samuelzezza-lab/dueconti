import "./globals.css";
import "./mutuo-fisco.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: "Finanza Chiara — Calcolatori finanziari personali e aziendali",
  description: "Calcolatori e guide per mutui, stipendio, Partita IVA, auto aziendali, risparmio e investimenti. Formule trasparenti e ipotesi dichiarate.",
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
