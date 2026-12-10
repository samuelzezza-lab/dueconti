import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://prezzospesa.it"),
  title: { default: "FARO — Controllo operativo per agenti AI", template: "%s | FARO" },
  description: "Permessi, approvazioni umane e audit trail per le azioni dei tuoi agenti AI. Controllo prima dell'esecuzione.",
  applicationName: "FARO",
  openGraph: { type: "website", locale: "it_IT", siteName: "FARO", title: "FARO — Lascia agire l’AI. Non alla cieca.", description: "Un livello di controllo tra gli agenti AI e le azioni che possono compiere." },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="it"><body>
    <header className="site-header"><div className="container nav-inner">
      <Link href="/" className="brand" aria-label="FARO, pagina iniziale"><span className="brand-symbol"><i/><i/><i/></span><span>FARO<small>AI CONTROL LAYER</small></span></Link>
      <nav className="main-nav"><a href="/#prodotto">Prodotto</a><a href="/#come-funziona">Come funziona</a><Link href="/security">Sicurezza</Link></nav>
      <Link className="nav-cta" href="/console">Apri la sandbox <span>↗</span></Link>
    </div></header>
    {children}
    <footer className="site-footer"><div className="container footer-main"><div className="brand footer-brand"><span className="brand-symbol"><i/><i/><i/></span><span>FARO<small>AI CONTROL LAYER</small></span></div><p>Autonomia, con confini chiari.</p><div className="footer-links"><Link href="/security">Sicurezza e limiti</Link><Link href="/privacy">Privacy</Link><Link href="/console">Sandbox</Link></div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} FARO. Progetto in fase di sviluppo.</span><span>prezzospesa.it · Accesso anticipato</span></div></footer>
  </body></html>;
}
