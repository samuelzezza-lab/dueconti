import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: {
    default: "Samuel — Salute, spesa e risparmio in un unico assistente gratuito",
    template: "%s | Samuel",
  },
  description: "Assistente gratuito per orientarti tra rimborsi, visite, appuntamenti e offerte spesa in Italia.",
  applicationName: "Samuel",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "it_IT",
    url: "https://prezzospesa.it",
    siteName: "Samuel",
    title: "Samuel — Rimborsi, visite, offerte spesa e appuntamenti",
    description: "Un unico punto di partenza per salute, spesa e risparmio quotidiano.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Samuel — Rimborsi, visite, offerte spesa e appuntamenti",
    description: "Un assistente gratuito per salute, spesa e risparmio.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
