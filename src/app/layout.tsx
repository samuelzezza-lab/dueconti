import "./globals.css";
import "./rimborso24.css";
import "./portale-italia.css";
import "./portale-dashboard.css";
import "./salutemia.css";
import type { Metadata } from "next";
export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: "SaluteMia — Il tuo percorso di cura, sempre con te",
  description: "Organizza il tuo percorso di cura, trova i servizi sanitari e registra i progressi della riabilitazione.",
  robots: { index: false, follow: false },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
