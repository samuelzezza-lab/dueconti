import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://prezzospesa.it'),
  title: { default: 'Margine — Procurement & Spend Intelligence', template: '%s | Margine' },
  description: 'Individua anomalie di spesa, fatture duplicate e prezzi fuori linea tra fornitori e sedi aziendali.',
  applicationName: 'Margine',
  openGraph: { type: 'website', locale: 'it_IT', siteName: 'Margine', title: 'Margine — La spesa aziendale, sotto controllo.', description: 'Intelligence operativa per acquisti, amministrazione e direzione finanziaria.' },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="it"><body>
    <header className="site-header"><div className="container nav-inner">
      <Link href="/" className="brand" aria-label="Margine, pagina iniziale"><span className="brand-symbol"><i/><i/><i/></span><span>MARGINE<small>SPEND INTELLIGENCE</small></span></Link>
      <nav className="main-nav"><a href="/#prodotto">Piattaforma</a><a href="/#come-funziona">Come funziona</a><Link href="/security">Dati e sicurezza</Link></nav>
      <Link className="nav-cta" href="/console">Apri la demo <span>↗</span></Link>
    </div></header>
    {children}
    <footer className="site-footer"><div className="container footer-main"><div className="brand footer-brand"><span className="brand-symbol"><i/><i/><i/></span><span>MARGINE<small>SPEND INTELLIGENCE</small></span></div><p>Più controllo sulla spesa. Più margine per l'azienda.</p><div className="footer-links"><Link href="/security">Dati e sicurezza</Link><Link href="/privacy">Privacy</Link><Link href="/console">Demo operativa</Link></div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} Margine · Prototipo in validazione</span><span>Le cifre dimostrative non rappresentano risultati di clienti.</span></div></footer>
  </body></html>;
}