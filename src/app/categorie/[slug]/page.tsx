import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const revalidate = 900;

const content: Record<string, { intro: string; detail: string; examples: string[] }> = {
  sanita: { intro: "Ospedali, cliniche e prestazioni sanitarie", detail: "Confronta tariffe private e intramoenia, informazioni sul Servizio Sanitario Nazionale e tempi di attesa. Regime, sede, data e fonte restano sempre distinti.", examples: ["Visite specialistiche", "Esami diagnostici", "Tariffe SSN e ticket", "Liste d'attesa"] },
  dentisti: { intro: "Confronta i trattamenti odontoiatrici", detail: "I preventivi devono specificare trattamento, materiali, componenti incluse, numero di elementi e fasi. Un impianto non viene confrontato con un pacchetto diverso.", examples: ["Igiene orale", "Otturazioni e devitalizzazioni", "Corone e impianti", "Ortodonzia e allineatori"] },
  banche: { intro: "Quanto costa davvero un conto o un servizio bancario?", detail: "Confrontiamo il costo annuo in base al profilo di utilizzo: canone, operazioni incluse, bonifici, prelievi e condizioni. Per mutui e prestiti distinguiamo TAN, TAEG e costo complessivo.", examples: ["Conti correnti", "Carte di debito e credito", "Bonifici e prelievi", "Mutui e prestiti"] },
  energia: { intro: "Confronta luce e gas sui tuoi consumi", detail: "Il confronto deve considerare quota fissa, prezzo dell'energia, indicizzazione, potenza, consumi, imposte e durata delle condizioni economiche.", examples: ["Offerte luce", "Offerte gas", "Prezzo fisso e variabile", "Stima della spesa annuale"] },
  auto: { intro: "Confronta i costi per la tua auto", detail: "Interventi comparabili richiedono veicolo compatibile, ricambi, ore di manodopera e costi accessori dichiarati.", examples: ["Tagliando", "Revisione", "Cambio gomme", "Batteria e riparazioni"] },
  casa: { intro: "Servizi e manutenzioni per la casa", detail: "Uscita, manodopera, materiali, urgenza e garanzie devono essere evidenziati per evitare preventivi non confrontabili.", examples: ["Idraulico", "Elettricista", "Caldaia", "Manutenzioni domestiche"] },
  assicurazioni: { intro: "Confronta polizze e coperture", detail: "Premio, franchigie, massimali, esclusioni, garanzie e profilo assicurativo devono essere confrontati insieme.", examples: ["RC Auto", "Casa", "Infortuni", "Responsabilità civile"] },
  telefonia: { intro: "Confronta telefonia e connessioni", detail: "Canone, costi di attivazione, modem, vincoli, rimodulazioni e condizioni promozionali vanno considerati nel costo totale.", examples: ["Offerte mobile", "Fibra casa", "Attivazione", "Vincoli e costi di recesso"] },
  istruzione: { intro: "Confronta corsi e formazione", detail: "Costo totale, durata, materiali, esami, attestati e requisiti di accesso devono essere visibili prima dell'iscrizione.", examples: ["Corsi professionali", "Lingue", "Formazione digitale", "Preparazione esami"] },
  trasporti: { intro: "Confronta servizi e abbonamenti di trasporto", detail: "Prezzo, zone coperte, durata, fasce orarie e condizioni di utilizzo determinano il reale valore di un abbonamento.", examples: ["Abbonamenti urbani", "Treni", "Trasporto extraurbano", "Mobilità condivisa"] },
};

type Category = { id: string; codice: string; nome: string; descrizione: string | null };
type Service = { id: string; nome: string; descrizione: string | null; unita_comparazione: string | null };
type Price = { operatore: string; nome_sede: string | null; comune: string | null; provincia: string | null; servizio: string; importo: number | null; importo_min: number | null; importo_max: number | null; valuta: string; tipo_prezzo: string; regime: string | null; rilevato_il: string; fonte_url: string | null };

async function api<T>(path: string): Promise<T[]> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!base || !key) return [];
  try {
    const response = await fetch(`${base}/rest/v1/${path}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      next: { revalidate: 900 },
    });
    if (!response.ok) return [];
    return await response.json() as T[];
  } catch { return []; }
}

const money = (value: number | null, currency = "EUR") => value === null ? "Non pubblicato" : new Intl.NumberFormat("it-IT", { style: "currency", currency }).format(value);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = content[slug];
  return { title: item ? `${item.intro} — confronta costi e condizioni` : "Categoria", description: item?.detail, robots: { index: false, follow: true } };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const copy = content[slug];
  if (!copy) notFound();

  const categories = await api<Category>(`categorie_servizi?codice=eq.${encodeURIComponent(slug)}&select=id,codice,nome,descrizione`);
  const category = categories[0];
  const services = category ? await api<Service>(`servizi_catalogo?categoria_id=eq.${category.id}&attivo=eq.true&select=id,nome,descrizione,unita_comparazione&order=nome.asc`) : [];
  const prices = category ? await api<Price>(`v_comparatore_prezzi?codice_categoria=eq.${encodeURIComponent(slug)}&select=operatore,nome_sede,comune,provincia,servizio,importo,importo_min,importo_max,valuta,tipo_prezzo,regime,rilevato_il,fonte_url&order=importo.asc.nullslast`) : [];

  return <div className="wrap py-10 md:py-14">
    <nav aria-label="Percorso" className="text-sm text-slate-500"><a href="/" className="hover:text-blue-700">Home</a><span className="mx-2">/</span>{category?.nome ?? "Categoria"}</nav>
    <div className="mt-5 max-w-3xl">
      <p className="eyebrow">Confronto indipendente · Copertura nazionale</p>
      <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">{copy.intro}</h1>
      <p className="mt-4 text-base leading-7 text-slate-600">{copy.detail}</p>
    </div>

    {slug === "sanita" && <div className="mt-6 flex flex-wrap gap-3">
      <a href="/prezzi" className="primary">Confronta prezzi sanitari →</a>
      <a href="/attese" className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold">Liste d'attesa</a>
    </div>}

    <section className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow">Catalogo</p><h2 className="mt-2 text-2xl font-extrabold text-slate-900">Cosa puoi confrontare</h2></div>
        <span className="text-sm text-slate-500">{services.length} voci catalogate</span>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(services.length ? services : copy.examples.map((name, i) => ({ id: String(i), nome: name, descrizione: null, unita_comparazione: null }))).map(service => <div key={service.id} className="rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="font-bold text-slate-900">{service.nome}</h3>
          {service.descrizione && <p className="mt-1 text-sm leading-5 text-slate-500">{service.descrizione}</p>}
        </div>)}
      </div>
    </section>

    <section className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow">Dati documentati</p><h2 className="mt-2 text-2xl font-extrabold text-slate-900">Prezzi e operatori disponibili</h2></div>
        <span className="text-sm text-slate-500">{prices.length} prezzi verificati</span>
      </div>
      {prices.length ? <div className="mt-5 grid gap-3">
        {prices.map((price, i) => <article key={i} className="panel flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="min-w-[220px] flex-1">
            <h3 className="font-extrabold text-slate-900">{price.servizio}</h3>
            <p className="mt-1 text-sm text-slate-600">{price.operatore}{price.nome_sede ? ` · ${price.nome_sede}` : ""}</p>
            <p className="mt-1 text-xs text-slate-500">{[price.comune, price.provincia, price.regime].filter(Boolean).join(" · ")}</p>
            <p className="mt-2 text-xs text-slate-500">Rilevato il {new Date(price.rilevato_il).toLocaleDateString("it-IT")} · Fonte verificata</p>
            {price.fonte_url && <a href={price.fonte_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-10 items-center text-sm font-bold text-blue-700 underline">Consulta la fonte →</a>}
          </div>
          <strong className="text-xl text-slate-900">{price.tipo_prezzo === "range" ? `${money(price.importo_min, price.valuta)} – ${money(price.importo_max, price.valuta)}` : money(price.importo, price.valuta)}</strong>
        </article>)}
      </div> : <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-6 md:p-8">
        <h3 className="font-extrabold text-slate-900">Stiamo completando la raccolta dei dati verificati.</h3>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Il catalogo è già predisposto, ma al momento non abbiamo prezzi pubblici verificati da mostrare per questa categoria. Non inventiamo tariffe e non trasformiamo le stime in offerte reali.</p>
      </div>}
    </section>

    <section className="mt-10 rounded-2xl bg-slate-50 p-5 md:p-7">
      <h2 className="font-extrabold text-slate-900">Come leggere i risultati</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">I risultati mostrano soltanto dati verificati e non scaduti. La presenza di un operatore non implica disponibilità immediata. Le sponsorizzazioni, quando introdotte, saranno sempre etichettate e non modificheranno l'ordine dei risultati organici.</p>
      <a href="/metodo" className="mt-3 inline-flex min-h-10 items-center text-sm font-bold text-blue-700 underline">Fonti, verifiche e metodologia →</a>
    </section>
  </div>;
}
