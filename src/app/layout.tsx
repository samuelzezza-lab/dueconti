import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nei Tempi — Controlla i tempi di attesa SSN",
  description: "Controlla gratuitamente i tempi di attesa di una visita o un esame SSN e prepara una richiesta di verifica del percorso di tutela.",
  applicationName: "Nei Tempi",
  openGraph: { title: "Nei Tempi — I tuoi tempi di attesa, sotto controllo", description: "Verifica orientativa e gratuita dei tempi di attesa SSN.", locale: "it_IT", type: "website" }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
