import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
  title: { default: "Radar Italia — Confronta prima di scegliere", template: "%s | Radar Italia" },
  description: "Confronta prezzi, tempi e condizioni in Italia. Attiva il Radar per monitorare ribassi e disponibilità verificate.",
  openGraph: { type: "website", locale: "it_IT", siteName: "Radar Italia", title: "Radar Italia — Confronta prima di scegliere", description: "Prezzi, tempi e condizioni dei servizi essenziali, con fonti e date verificabili." },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="it"><body>
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="wrap flex min-h-[72px] items-center justify-between gap-4">
        <a href="/" className="flex items-center gap-3" aria-label="Radar Italia home">
          <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-blue-700 text-lg font-black text-teal-700">R</span>
          <strong className="text-xl tracking-tight text-slate-900">radar<span className="text-blue-700">italia</span></strong>
        </a>
        <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex">
          <a href="/categorie/sanita" className="hover:text-blue-700">Sanità</a>
          <a href="/categorie/dentisti" className="hover:text-blue-700">Dentisti</a>
          <a href="/categorie/banche" className="hover:text-blue-700">Banche</a>
          <a href="/categorie/energia" className="hover:text-blue-700">Energia</a>
          <a href="/radar" className="hover:text-blue-700">Radar</a>
          <a href="/metodo" className="hover:text-blue-700">Fonti e metodo</a>
        </nav>
        <a href="/radar" className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800">Attiva Radar</a>
      </div>
    </header>
    <main>{children}</main>
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="wrap flex flex-col gap-3 py-8 text-sm text-slate-500 sm:flex-row sm:justify-between">
        <span>© 2026 Radar Italia · Confronti gratuiti, fonti documentate.</span>
        <div className="flex flex-wrap gap-5"><a href="/metodo">Fonti e metodo</a><a href="/categorie/sanita">Sanità</a><a href="/attese">Liste d'attesa</a></div>
      </div>
    </footer>
  </body></html>;
}
