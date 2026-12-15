import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: "DopoVisita — Le indicazioni, sempre con te",
  description: "Un modo semplice e protetto per consegnare ai pazienti documenti e indicazioni dopo la visita medica.",
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
