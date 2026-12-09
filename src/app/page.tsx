const categories = [
  { slug: "sanita", number: "01", name: "Sanità", description: "Ospedali, cliniche, prestazioni, prezzi e tempi di attesa.", status: "Dati verificati disponibili", tone: "blue", icon: "＋" },
  { slug: "dentisti", number: "02", name: "Dentisti", description: "Confronta trattamenti, materiali e preventivi completi.", status: "Catalogo predisposto", tone: "teal", icon: "✳" },
  { slug: "banche", number: "03", name: "Banche", description: "Conti, carte, bonifici, prelievi e costo annuo effettivo.", status: "Catalogo predisposto", tone: "indigo", icon: "€" },
  { slug: "energia", number: "04", name: "Energia", description: "Luce e gas: quote fisse, consumi e spesa annuale.", status: "Catalogo predisposto", tone: "amber", icon: "ϟ" },
  { slug: "auto", number: "05", name: "Auto e mobilità", description: "Revisioni, tagliandi, ricambi e manutenzione.", status: "Catalogo predisposto", tone: "slate", icon: "↗" },
  { slug: "casa", number: "06", name: "Casa e servizi", description: "Idraulici, elettricisti e manutenzioni domestiche.", status: "Catalogo predisposto", tone: "teal", icon: "⌂" },
  { slug: "assicurazioni", number: "07", name: "Assicurazioni", description: "Polizze, coperture, premi e condizioni contrattuali.", status: "In acquisizione", tone: "blue", icon: "◇" },
  { slug: "telefonia", number: "08", name: "Telefonia", description: "Mobile, fibra, canoni, attivazione e vincoli.", status: "In acquisizione", tone: "indigo", icon: "⌁" },
  { slug: "istruzione", number: "09", name: "Istruzione", description: "Corsi, formazione, costi e attestati.", status: "In acquisizione", tone: "amber", icon: "▤" },
  { slug: "trasporti", number: "10", name: "Trasporti", description: "Abbonamenti e servizi di mobilità.", status: "In acquisizione", tone: "slate", icon: "⇄" },
];

export default function Home() {
  return (
    <>
      <section className="border-b border-slate-200 bg-white">
        <div className="wrap grid gap-12 py-16 md:grid-cols-[1.15fr_.85fr] md:items-center md:py-24">
          <div>
            <p className="eyebrow">Un punto di riferimento indipendente</p>
            <h1 className="mt-5 max-w-3xl text-4xl font-black leading-[1.08] tracking-[-.045em] text-slate-900 sm:text-5xl md:text-[58px]">
              Prima di scegliere, <span className="text-blue-700">confronta.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              Prezzi, tempi e condizioni dei servizi essenziali. Informazioni documentate, costi spiegati e alternative confrontabili in un'unica piattaforma gratuita.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="/radar" className="primary inline-flex items-center gap-3">Attiva il Radar <span aria-hidden>→</span></a>
              <a href="#categorie" className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold">Esplora le categorie</a>
            </div>
            <p className="mt-5 text-xs text-slate-500">Gratuito · Nessuna registrazione necessaria · Pubblico e privato a confronto</p>
          </div>
          <div className="panel p-6 md:p-8">
            <p className="eyebrow">Non solo il prezzo più basso</p>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">Capisci quanto spenderai davvero.</h2>
            <div className="mt-7 space-y-5">
              {[
                ["01", "Costi completi", "Prezzo, componenti, commissioni e condizioni, quando disponibili."],
                ["02", "Confronti corretti", "Mettiamo a confronto solo servizi con caratteristiche compatibili."],
                ["03", "Fonti visibili", "Ogni dato mostra provenienza, data e stato di verifica."],
                ["04", "Nessuna classifica comprata", "La pubblicità resta separata dai risultati del confronto."]
              ].map(item => <div key={item[0]} className="flex gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-sm font-extrabold text-blue-700">{item[0]}</span>
                <div><h3 className="font-bold text-slate-900">{item[1]}</h3><p className="mt-1 text-sm leading-6 text-slate-500">{item[2]}</p></div>
              </div>)}
            </div>
          </div>
        </div>
      </section>

      <section id="categorie" className="wrap py-14 md:py-20">
        <div className="max-w-2xl">
          <p className="eyebrow">Una sola piattaforma, molti settori</p>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Scegli cosa vuoi confrontare.</h2>
          <p className="mt-4 text-base leading-7 text-slate-600">La copertura è nazionale. La disponibilità dei dati varia per categoria, territorio e fonte: mostriamo solo ciò che possiamo documentare.</p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map(category => <a key={category.slug} href={`/categorie/${category.slug}`} className="panel group flex min-h-56 flex-col p-6 transition hover:-translate-y-1 hover:border-blue-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black tracking-widest text-slate-400">{category.number}</span>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-slate-50 text-2xl font-bold text-blue-700">{category.icon}</span>
            </div>
            <h3 className="mt-5 text-xl font-extrabold text-slate-900 group-hover:text-blue-700">{category.name}</h3>
            <p className="mt-2 flex-1 text-sm leading-6 text-slate-500">{category.description}</p>
            <div className="mt-5 flex items-center justify-between gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600">{category.status}</span>
              <span className="text-sm font-bold text-blue-700">Apri →</span>
            </div>
          </a>)}
        </div>
      </section>

      <section className="wrap pb-10">
        <div className="rounded-2xl border border-blue-100 bg-blue-50 px-6 py-8 md:flex md:items-center md:justify-between md:px-9">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.15em] text-blue-700">La funzione che lavora per te</p>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900">Il Radar controlla. Tu ricevi gli aggiornamenti.</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Imposta un prezzo o una data obiettivo: il sistema registra ribassi e nuove disponibilità quando le fonti verificabili si aggiornano.</p>
          </div>
          <a href="/radar" className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-blue-700 px-5 font-bold text-white md:mt-0">Attiva il Radar →</a>
        </div>
      </section>

      <section className="wrap pb-16">
        <div className="rounded-2xl bg-slate-900 px-6 py-9 text-white md:flex md:items-center md:justify-between md:px-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.15em] text-blue-200">Il primo settore operativo</p>
            <h2 className="mt-3 text-2xl font-extrabold">Sanità: prezzi e tempi documentati</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">Confronta le prestazioni sanitarie disponibili, consulta le fonti e distingui il pubblico dal privato.</p>
          </div>
          <a href="/categorie/sanita" className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-white px-5 font-bold text-slate-900 md:mt-0">Vai al confronto →</a>
        </div>
      </section>
    </>
  );
}
