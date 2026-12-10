import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://prezzospesa.it"),
  title: { default: "Fuorisede — La vita fuori casa, più semplice", template: "%s | Fuorisede" },
  description: "Università, spesa, cucina e vita da coinquilini: tutto quello che serve per vivere bene da fuorisede, in un unico posto.",
  applicationName: "Fuorisede",
  openGraph: { type: "website", locale: "it_IT", siteName: "Fuorisede", title: "Fuorisede — Fuori casa. Mai da solo.", description: "Studia meglio, spendi meno e organizza la vita fuori casa." },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="it"><body>{children}</body></html>; }
