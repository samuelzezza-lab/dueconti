import type { Metadata } from "next";
import "./landing.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: "Svolta — Le cose da fare, senza rincorrerle",
  description: "Un progetto per semplificare le attività quotidiane tra sanità, poste, banche, pubblica amministrazione e servizi per la casa.",
  applicationName: "Svolta",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "it_IT",
    url: "https://prezzospesa.it",
    siteName: "Svolta",
    title: "Svolta — Le cose da fare, senza rincorrerle",
    description: "Un solo posto per semplificare le operazioni che oggi ti rubano tempo.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Svolta — Le cose da fare, senza rincorrerle",
    description: "Un solo posto per semplificare le operazioni di ogni giorno.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="it">
      <body style={{ margin: 0, minHeight: "100vh", background: "#ffffff" }}>{children}</body>
    </html>
  );
}
