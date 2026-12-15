import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: "Pratica — Il percorso continua, anche dopo la visita",
  description: "Pratica aiuta i professionisti a condividere indicazioni, documenti e promemoria in un percorso semplice da seguire per ogni cliente.",
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
