import type { Metadata } from "next";
import "./landing.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: "TracciaHR — Registro operativo per l'AI nel recruiting",
  description: "Documenta strumenti AI, supervisione umana e revisioni nei processi di selezione. Un workspace locale, semplice e trasparente.",
  applicationName: "TracciaHR",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "it_IT",
    url: "https://prezzospesa.it",
    siteName: "TracciaHR",
    title: "TracciaHR — Le decisioni restano umane",
    description: "Registro operativo per l'uso dell'intelligenza artificiale nei processi di selezione.",
  },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
