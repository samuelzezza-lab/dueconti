import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: "VigilaMed — Sicurezza e tracciabilità dei dispositivi sanitari",
  description: "Workspace operativo per confrontare gli avvisi di sicurezza con l’inventario dei dispositivi e documentare le verifiche.",
  applicationName: "VigilaMed",
  robots: { index: true, follow: true },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
