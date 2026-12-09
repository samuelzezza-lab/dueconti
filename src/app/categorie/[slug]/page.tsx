import Link from "next/link";
import { notFound } from "next/navigation";

const CATEGORIES = {
  sanita: { name: "Sanità", intro: "Ospedali, cliniche, visite, esami e tempi d'attesa.", detail: "Confronta prestazioni, regime SSN o privato, tariffe pubblicate e tempi di attesa. I dati sanitari sono distinti per struttura, sede e prestazione.", points: ["Visite specialistiche ed esami diagnostici", "Tempi d'attesa pubblici e prestazioni intramoenia", "Tariffe private con inclusioni e condizioni"] },
  dentisti: { name: "Dentisti", intro: "Igiene, cure, impianti, ortodonzia e preventivi.", detail: "Un preventivo odontoiatrico va confrontato per singola prestazione, materiali, tecnica, numero di sedute e controlli inclusi. Non mettiamo sullo stesso piano pacchetti diversi.", points: ["Igiene orale e conservativa", "Impianti, protesi e chirurgia", "Ortodonzia e diagnostica"] },
  veterinari: { name: "Veterinari", intro: "Visite, vaccini, esami, interventi e urgenze.", detail: "Le tariffe veterinarie dipendono da specie, peso, farmaci, anestesia e prestazioni accessorie. Il catalogo distingue queste condizioni per evitare confronti ingannevoli.", points: ["Visite, vaccinazioni e microchip", "Esami, radiografie ed ecografie", "Chirurgia, sterilizzazione e pronto soccorso"] },
  auto: { name: "Auto", intro: "Revisioni, tagliandi, riparazioni e pneumatici.", detail: "Un prezzo auto è confrontabile solo indicando veicolo, motorizzazione, ricambi, manodopera, IVA e operazioni incluse. Le offerte non omogenee restano separate.", points: ["Revisioni e controlli periodici", "Tagliandi e manutenzione", "Pneumatici, freni e riparazioni"] },
  casa: { name: "Casa", intro: "Idraulici, elettricisti, caldaie e manutenzione.", detail: "Per gli interventi domestici contano uscita, manodopera, materiali, urgenza, fascia oraria e garanzia. Il costo finale va distinto dal semplice diritto di chiamata.", points: ["Idraulica ed elettricità", "Caldaie, climatizzazione e controlli", "Riparazioni e manutenzione"] },
  energia: { name: "Luce e gas", intro: "Tariffe, costi effettivi e condizioni contrattuali.", detail: "Confrontiamo il costo annuo stimato solo a parità di consumi e profilo. Evidenziamo quota fissa, prezzo energia, durata, rinnovo e condizioni economiche.", points: ["Luce: prezzo energia e quote fisse", "Gas: materia prima e costi di commercializzazione", "Condizioni contrattuali e scadenze"] },
} as const;

type Slug = keyof typeof CATEGORIES;
type Offer = { operatore: string; nome_sede: string | null; comune: string | null; provincia: string | null; servizio: string; importo: number | null; importo_min: number | null; importo_max: number | null; tipo_prezzo: string; regime: string | null; unita: string | null; frequenza: string | null; rilevato_il: string; valido_a: string | null; fonte_url: string | null };
type Service = { id: string; nome: string; descrizione: string | null; attributi_comparabilita: Record<string, boolean> };
type EnergyOffer = { commodity: "E" | "G" | "D"; codice_offerta: string; partita_iva_venditore: string; nome_offerta: string | null; tipo_cliente: string | null; tipo_prezzo: string | null; data_fine: string | null; data_fonte: string; fonte_url: string; contatti: { sito?: string | null; pagina_offerta?: string | null }; componenti: Array<{ nome: string | null; macroarea: string | null; descrizione: string | null; prezzi: Array<{ fascia: string | null; prezzo: number | null; unita: string | null }> }> };

const api = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
async function readRows<T>(path: string): Promise<T[]> {
  if (!api || !key) return [];
  try {
    const response = await fetch(`${api}/rest/v1/${path}`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, next: { revalidate: 900 } });
    if (!response.ok) return [];
    return await response.json() as T[];
  } catch { return []; }
}
const unitLabel = (code: string | null) => ({ "01": "€/anno", "02": "€/kW", "03": "€/kWh", "04": "€/Smc", "05": "€", "06": "%" } as Record<string,string>)[code ?? ""] ?? "";
const energyType = (code: string | null) => ({ "01": "Prezzo fisso", "02": "Prezzo variabile", "03": "Flat", "04": "Mista" } as Record<string,string>)[code ?? ""] ?? "Condizioni dell’offerta";
const customerType = (code: string | null) => ({ "01": "Domestico", "02": "Altri usi", "03": "Condominio uso domestico" } as Record<string,string>)[code ?? ""] ?? "Cliente non specificato";
const macroLabel = (code: string | null) => ({ "01": "Quota fissa commerciale", "02": "Quota energia commerciale", "04": "Prezzo energia" } as Record<string,string>)[code ?? ""] ?? "Componente";
const euro = (value: number | null) => value === null ? "Prezzo su richiesta" : new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(value);
const date = (value: string) => new Intl.DateTimeFormat("it-IT", { dateStyle: "medium" }).format(new Date(value));

export function generateStaticParams() { return Object.keys(CATEGORIES).map((slug) => ({ slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(slug in CATEGORIES)) return { title: "Categoria non trovata" };
  const category = CATEGORIES[slug as Slug];
  return { title: `${category.name}: confronta servizi e prezzi verificati`, description: category.intro };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(slug in CATEGORIES)) notFound();
  const category = CATEGORIES[slug as Slug];
  const categories = await readRows<{ id: string; codice: string }>(`categorie_servizi?select=id,codice&codice=eq.${slug}&attiva=eq.true&limit=1`);
  const categoryId = categories[0]?.id;
  const [services, offers, energyOffers] = await Promise.all([
    categoryId ? readRows<Service>(`servizi_catalogo?select=id,nome,descrizione,attributi_comparabilita&categoria_id=eq.${categoryId}&attivo=eq.true&order=nome.asc`) : Promise.resolve([]),
    readRows<Offer>(`v_comparatore_prezzi_verificati?select=operatore,nome_sede,comune,provincia,servizio,importo,importo_min,importo_max,tipo_prezzo,regime,unita,frequenza,rilevato_il,valido_a,fonte_url&codice_categoria=eq.${slug}&order=rilevato_il.desc&limit=60`),
    slug === "energia" ? Promise.all([\n      readRows<EnergyOffer>("v_energia_offerte_pubbliche?select=commodity,codice_offerta,partita_iva_venditore,nome_offerta,tipo_cliente,tipo_prezzo,data_fine,data_fonte,fonte_url,contatti,componenti&tipo_cliente=eq.01&commodity=eq.E&order=nome_offerta.asc&limit=15"),\n      readRows<EnergyOffer>("v_energia_offerte_pubbliche?select=commodity,codice_offerta,partita_iva_venditore,nome_offerta,tipo_cliente,tipo_prezzo,data_fine,data_fonte,fonte_url,contatti,componenti&tipo_cliente=eq.01&commodity=eq.G&order=nome_offerta.asc&limit=15"),\n      readRows<EnergyOffer>("v_energia_offerte_pubbliche?select=commodity,codice_offerta,partita_iva_venditore,nome_offerta,tipo_cliente,tipo_prezzo,data_fine,data_fonte,fonte_url,contatti,componenti&tipo_cliente=eq.01&commodity=eq.D&order=nome_offerta.asc&limit=10"),\n    ]).then((groups) => groups.flat()) : Promise.resolve([]),
  ]);
  const activeOffers = offers.filter((offer) => !offer.valido_a || new Date(offer.valido_a) >= new Date(new Date().toDateString()));
  const moneyText = (offer: Offer) => { const amount = offer.importo !== null ? euro(offer.importo) : offer.importo_min !== null && offer.importo_max !== null ? `${euro(offer.importo_min)} – ${euro(offer.importo_max)}` : offer.importo_min !== null ? `Da ${euro(offer.importo_min)}` : offer.importo_max !== null ? `Fino a ${euro(offer.importo_max)}` : "Prezzo su richiesta"; return offer.unita ? `${amount} / ${offer.unita}` : amount; };
  return <div className="wrap py-10 md:py-14">
    <nav className="text-sm text-slate-500"><Link href="/" className="underline">Home</Link> / <Link href="/#categorie" className="underline">Categorie</Link> / {category.name}</nav>
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 md:p-10">
      <p className="eyebrow">Categoria Radar Italia</p>
      <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-950 md:text-5xl">{category.name}</h1>
      <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-600">{category.intro}</p>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-500">{category.detail}</p>
      <div className="mt-7 flex flex-wrap gap-3"><Link href={`/radar?categoria=${slug}`} className="primary inline-flex items-center">Monitora con Radar →</Link><Link href="/metodo" className="inline-flex min-h-12 items-center rounded-xl border border-slate-200 px-5 text-sm font-bold">Come verifichiamo i dati</Link></div>
    </section>
    <section className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">Catalogo servizi</p><h2 className="mt-2 text-2xl font-extrabold">Cosa puoi confrontare</h2></div><span className="text-sm text-slate-500">{services.length} servizi a catalogo</span></div>
      {services.length ? <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{services.map((service) => <article key={service.id} className="panel p-5"><h3 className="font-bold text-slate-900">{service.nome}</h3>{service.descrizione && <p className="mt-2 text-sm leading-6 text-slate-600">{service.descrizione}</p>}<p className="mt-4 text-xs text-slate-500">Confronto basato su caratteristiche e condizioni della prestazione.</p></article>)}</div> : <div className="panel mt-5 p-6 text-sm text-slate-600">Il catalogo di questa categoria è in preparazione.</div>}
    </section>
    <section className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">Dati disponibili</p><h2 className="mt-2 text-2xl font-extrabold">{slug === "energia" ? "Offerte luce e gas dal Portale Offerte" : "Prezzi e operatori verificati"}</h2></div><span className="text-sm text-slate-500">{slug === "energia" ? energyOffers.length + " offerte mostrate" : activeOffers.length + " rilevazioni disponibili"}</span></div>
      {slug === "energia" && energyOffers.length > 0 && <div className="mt-5 grid gap-4 md:grid-cols-2">{energyOffers.map((offer) => <article key={offer.commodity + "-" + offer.codice_offerta + "-" + offer.partita_iva_venditore + "-" + offer.data_fonte} className="panel p-5"><div className="flex items-start justify-between gap-3"><div><span className="text-xs font-bold uppercase tracking-wider text-slate-500">{offer.commodity === "E" ? "Energia elettrica" : offer.commodity === "G" ? "Gas naturale" : "Dual fuel"}</span><h3 className="mt-1 font-extrabold">{offer.nome_offerta || "Offerta mercato libero"}</h3><p className="mt-1 text-xs text-slate-500">{energyType(offer.tipo_prezzo)} · {customerType(offer.tipo_cliente)}</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">Open Data ARERA</span></div><p className="mt-3 text-xs text-slate-500">Venditore identificato da P.IVA · {offer.partita_iva_venditore}</p><div className="mt-4 space-y-2">{offer.componenti.slice(0,4).map((component,index)=><div key={(component.nome || "componente") + index} className="rounded-lg bg-slate-50 p-3"><p className="text-sm font-bold">{component.nome || "Componente economica"}</p><p className="mt-0.5 text-xs text-slate-500">{macroLabel(component.macroarea)}{component.descrizione ? " · " + component.descrizione : ""}</p><div className="mt-1 flex flex-wrap gap-2 text-xs text-slate-600">{component.prezzi.slice(0,3).map((price,j)=><span key={j}>{price.prezzo === null ? "Prezzo non indicato" : new Intl.NumberFormat("it-IT",{maximumFractionDigits:6}).format(price.prezzo)}{price.unita ? " " + unitLabel(price.unita) : ""}{price.fascia ? " · " + price.fascia : ""}</span>)}</div></div>)}</div><p className="mt-3 text-xs text-slate-500">Pubblicazione fonte: {date(offer.data_fonte)}{offer.data_fine ? " · Validità fino al " + date(offer.data_fine) : ""}</p><a className="mt-4 inline-flex text-sm font-bold text-blue-700 underline" href={offer.contatti?.pagina_offerta || offer.contatti?.sito || "https://www.ilportaleofferte.it/portaleOfferte/it/open-data.page"} target="_blank" rel="noreferrer">Apri dettagli dell'offerta ↗</a></article>)}</div>}
      {slug === "energia" && energyOffers.length > 0 && <p className="mt-4 text-xs leading-5 text-slate-500">Fonte: Portale Offerte — ARERA / Acquirente Unico. Open Data rilasciati con licenza CC-BY 4.0. Fotografia giornaliera: {date(energyOffers[0].data_fonte)}. <a className="font-bold underline" href="https://www.ilportaleofferte.it/portaleOfferte/it/open-data.page" target="_blank" rel="noreferrer">Consulta i dati ufficiali ↗</a></p>}\n      {activeOffers.length > 0 ? <div className="mt-5 grid gap-4 md:grid-cols-2">{activeOffers.map((offer, index) => <article key={index} className="panel p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-extrabold">{offer.operatore}</h3><p className="mt-1 text-sm text-slate-500">{offer.servizio}</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">Dato verificato</span></div><p className="mt-4 text-2xl font-black">{moneyText(offer)}</p><p className="mt-2 text-sm text-slate-600">{[offer.nome_sede, offer.comune, offer.provincia].filter(Boolean).join(" · ") || "Sede non specificata"}</p><p className="mt-2 text-xs text-slate-500">Rilevato il {date(offer.rilevato_il)}{offer.regime ? ` · ${offer.regime}` : ""}{offer.frequenza ? ` · ${offer.frequenza}` : ""}{offer.tipo_prezzo ? ` · ${offer.tipo_prezzo}` : ""}</p>{offer.fonte_url && <a className="mt-4 inline-flex text-sm font-bold text-blue-700 underline" href={offer.fonte_url} target="_blank" rel="noreferrer">Verifica la fonte originale ↗</a>}</article>)}</div> : slug === "energia" && energyOffers.length > 0 ? null : <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-6"><h3 className="font-bold text-amber-950">Nessun prezzo verificato pubblicabile al momento</h3><p className="mt-2 max-w-3xl text-sm leading-6 text-amber-900">Il catalogo è pronto, ma non abbiamo ancora osservazioni con fonte e condizioni sufficienti per un confronto affidabile in questa categoria. Non mostriamo prezzi medi inventati né schede di operatori non verificate. Per luce e gas, il confronto si attiva quando il Portale Offerte pubblica una nuova fotografia Open Data entro gli ultimi 30 giorni.</p></div>}
    </section>
    <section className="mt-12 rounded-2xl bg-slate-900 p-6 text-white md:p-8"><h2 className="text-xl font-extrabold">Cosa controlliamo in questa categoria</h2><ul className="mt-4 grid gap-3 text-sm text-slate-200 md:grid-cols-3">{category.points.map((point) => <li key={point} className="rounded-xl bg-white/10 p-4">{point}</li>)}</ul><p className="mt-5 text-xs leading-5 text-slate-400">Le rilevazioni sono pubblicate solo quando la fonte, la data e lo stato di verifica sono disponibili. Un catalogo di servizi non implica che siano già presenti operatori o offerte.</p></section>
  </div>;
}
