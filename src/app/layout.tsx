import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: "FiloMed — Il percorso del paziente, senza interruzioni",
  description: "Un flusso operativo per gestire le richieste, preparare le visite e chiudere le attività successive.",
  applicationName: "FiloMed",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
