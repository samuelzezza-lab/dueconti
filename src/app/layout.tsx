import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: "Pratica — Documenti chiari. Prossimi passi.",
  description: "La piattaforma per trasformare documenti e comunicazioni in riepiloghi e attività chiare, per professionisti, uffici e clienti.",
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
