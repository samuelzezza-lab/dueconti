import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: {
    default: "Operator — Workspace operativo aziendale",
    template: "%s | Operator",
  },
  description: "Un workspace per coordinare checklist amministrative, scadenze di incasso, richieste d'acquisto e preventivi. Ogni azione resta sotto controllo umano.",
  applicationName: "Operator",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "it_IT",
    url: "https://prezzospesa.it",
    siteName: "Operator",
    title: "Operator — Il lavoro operativo, sotto il tuo controllo",
    description: "Checklist, scadenze e acquisti in un unico workspace aziendale.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Operator — Workspace operativo aziendale",
    description: "Coordina il lavoro operativo e mantieni il controllo.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
