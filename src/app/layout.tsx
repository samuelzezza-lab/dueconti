import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: "PONTE — Il passaggio di cura, verificabile",
  description: "Control room dimostrativa per monitorare consegna, presa in carico e passaggi tra ospedale e territorio.",
  applicationName: "PONTE",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
