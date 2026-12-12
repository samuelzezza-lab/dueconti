import type { Metadata } from "next";
import "./studioflow.css";

export const metadata: Metadata = {
 metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://prezzospesa.it"),
 title: { default: "StudioFlow — La coda operativa dello studio medico", template: "%s | StudioFlow" },
 description: "Richieste, responsabilità e prossimi passi: un flusso di lavoro chiaro per studi medici e segreterie.",
 applicationName: "StudioFlow",
 openGraph: { type: "website", locale: "it_IT", siteName: "StudioFlow", title: "StudioFlow — La coda operativa dello studio medico", description: "Meno richieste disperse. Più controllo sul lavoro quotidiano dello studio." },
 robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
 return <html lang="it"><body>{children}</body></html>;
}
