import "./globals.css";
import "./mutuo-fisco.css";
import type { Metadata } from "next";
export const metadata: Metadata = {
 metadataBase: new URL("https://prezzospesa.it"),
 title: "Mutuo & Fisco P.IVA — Simulatore mutuo e reddito 2026/2027",
 description: "Simula il reddito netto della tua Partita IVA e stima la rata e l'importo del mutuo sostenibile.",
 robots: { index: true, follow: true },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
 return <html lang="it"><body>{children}</body></html>;
}
