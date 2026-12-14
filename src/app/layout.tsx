import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: {
    default: "Rimborso24 — Rimborsi, visite, offerte spesa e appuntamenti",
    template: "%s | Rimborso24",
  },
  description: "Strumenti gratuiti per rimborsi, confronto visite, appuntamenti e offerte spesa nei volantini italiani. Dati dei prezzi forniti da Prezzi in Vista.",
  applicationName: "Rimborso24",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "it_IT",
    url: "https://prezzospesa.it",
    siteName: "Rimborso24",
    title: "Rimborso24 — Rimborsi, visite, offerte spesa e appuntamenti",
    description: "Assistenza gratuita per preparare richieste e confrontare preventivi in modo trasparente.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Rimborso24 — Rimborsi, visite, offerte spesa e appuntamenti",
    description: "Strumenti gratuiti per orientarti e preparare le tue richieste.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
