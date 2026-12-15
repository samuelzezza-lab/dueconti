"use client";

import { useMemo, useState } from "react";

type ToolId = "mutuo" | "interesse" | "auto" | "iva";
const money = (n: number) => new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(Number.isFinite(n) ? n : 0);
const number = (v: string, fallback = 0) => { const n = Number(v.replace(",", ".")); return Number.isFinite(n) ? n : fallback; };
const tools: { id: ToolId; title: string; category: string; description: string; tag: string }[] = [
  { id: "mutuo", title: "Calcolo rata del mutuo", category: "Mutui e finanziamenti", description: "Rata, interessi complessivi e piano di rimborso.", tag: "Finanziamenti" },
  { id: "interesse", title: "Interesse composto", category: "Risparmio e investimenti", description: "Simula la crescita del capitale nel tempo con versamenti periodici.", tag: "Risparmio" },
  { id: "auto", title: "Costo reale dell’auto", category: "Auto e mobilità", description: "Stima il costo di utilizzo: carburante, assicurazione, bollo, manutenzione e acquisto.", tag: "Mobilità" },
  { id: "iva", title: "Scorporo e calcolo IVA", category: "Aziende e Partita IVA", description: "Calcola imponibile, IVA e totale a partire dall’aliquota scelta.", tag: "Imposte indirette" },
];
const categories = ["Tutti gli strumenti", "Stipendio e lavoro", "Aziende e Partita IVA", "Auto e mobilità", "Mutui e finanziamenti", "Risparmio e investimenti", "Casa e immobili", "Pensione e previdenza"];

export default function FinancePlatform() {
  const [active, setActive] = useState<ToolId | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Tutti gli strumenti");
  const [principal, setPrincipal] = useState("180000");
  const [rate, setRate] = useState("3.2");
  const [years, setYears] = useState("25");
  const [capital, setCapital] = useState("5000");
  const [monthly, setMonthly] = useState("200");
  const [returnRate, setReturnRate] = useState("4");
  const [duration, setDuration] = useState("20");
  const [carPrice, setCarPrice] = useState("30000");
  const [km, setKm] = useState("12000");
  const [consumption, setConsumption] = useState("6.2");
  const [fuelPrice, setFuelPrice] = useState("1.85");
  const [insurance, setInsurance] = useState("850");
  const [tax, setTax] = useState("250");
  const [maintenance, setMaintenance] = useState("600");
  const [ownershipYears, setOwnershipYears] = useState("5");
  const [vatGross, setVatGross] = useState("122");
  const [vatRate, setVatRate] = useState("22");
  const [vatMode, setVatMode] = useState<"add" | "extract">("extract");

  const mortgage = useMemo(() => {
    const p = Math.max(0, number(principal)); const r = Math.max(0, number(rate)) / 1200; const n = Math.max(1, number(years) * 12);
    const payment = r === 0 ? p / n : p * r / (1 - Math.pow(1 + r, -n));
    return { payment, total: payment * n, interest: payment * n - p, months: n };
  }, [principal, rate, years]);
  const compound = useMemo(() => {
    const p = Math.max(0, number(capital)); const c = Math.max(0, number(monthly)); const annual = Math.max(-99.99, number(returnRate)) / 100; const r = Math.pow(1 + annual, 1 / 12) - 1; const n = Math.max(0, number(duration) * 12);
    const initial = r === 0 ? p : p * Math.pow(1 + r, n);
    const contributions = r === 0 ? c * n : c * ((Math.pow(1 + r, n) - 1) / r);
    return { total: initial + contributions, paid: p + c * n, gain: initial + contributions - p - c * n };
  }, [capital, monthly, returnRate, duration]);
  const car = useMemo(() => {
    const yearsN = Math.max(1, number(ownershipYears)); const kmY = Math.max(0, number(km)); const fuel = kmY * Math.max(0, number(consumption)) / 100 * Math.max(0, number(fuelPrice));
    const annual = fuel + Math.max(0, number(insurance)) + Math.max(0, number(tax)) + Math.max(0, number(maintenance));
    return { fuel, annual, total: Math.max(0, number(carPrice)) + annual * yearsN, monthly: annual / 12, years: yearsN };
  }, [carPrice, km, consumption, fuelPrice, insurance, tax, maintenance, ownershipYears]);
  const vat = useMemo(() => { const amount = Math.max(0, number(vatGross)); const r = Math.max(0, number(vatRate)) / 100; return vatMode === "extract" ? { base: amount / (1 + r), iva: amount - amount / (1 + r), total: amount } : { base: amount, iva: amount * r, total: amount * (1 + r) }; }, [vatGross, vatRate, vatMode]);

  const filtered = tools.filter(t => (category === "Tutti gli strumenti" || t.category === category) && (t.title + " " + t.description + " " + t.category).toLowerCase().includes(query.toLowerCase()));
  const selected = tools.find(t => t.id === active);
  const field = (label: string, value: string, set: (v: string) => void, suffix?: string, step = "any") => (
    <label className="fin-field"><span>{label}</span><div className="fin-input-wrap"><input inputMode="decimal" type="number" min="0" step={step} value={value} onChange={e => set(e.target.value)} />{suffix && <small>{suffix}</small>}</div></label>
  );
  const result = (label: string, value: string, strong = false) => <div className={strong ? "fin-result fin-result-strong" : "fin-result"}><span>{label}</span><b>{value}</b></div>;

  return <main className="fin-app">
    <header className="fin-header"><a className="fin-brand" href="/" aria-label="Finanza Chiara home"><span className="fin-brand-mark">F</span><span><b>FINANZA CHIARA</b><small>Numeri chiari. Decisioni consapevoli.</small></span></a><nav><a href="#strumenti">Calcolatori</a><a href="#metodo">Fonti e metodo</a><a href="/chi-siamo">Chi siamo</a></nav><a className="fin-header-cta" href="#strumenti">Esplora gli strumenti <span>↗</span></a></header>
    <section className="fin-hero"><div className="fin-hero-copy"><span className="fin-eyebrow"><i/> FINANZA PERSONALE E AZIENDALE</span><h1>Capisci i tuoi numeri.<br/><em>Decidi con sicurezza.</em></h1><p>Strumenti di calcolo e guide per stipendio, impresa, auto, mutui, risparmio e investimenti. Risultati trasparenti, ipotesi dichiarate e fonti consultabili.</p><div className="fin-hero-actions"><a href="#strumenti" className="fin-primary">Trova un calcolatore <span>→</span></a><a href="#metodo" className="fin-secondary">Come verifichiamo i calcoli</a></div><div className="fin-trust"><span>✓ Formule esplicite</span><span>✓ Ipotesi trasparenti</span><span>✓ Nessun dato inventato</span></div></div><div className="fin-hero-visual"><div className="fin-visual-orbit"/><div className="fin-visual-card fin-visual-top"><small>SIMULAZIONE FINANZIARIA</small><b>Numeri, non supposizioni.</b><span>Calcoli comprensibili, voce per voce.</span></div><div className="fin-visual-main"><div className="fin-chart-head"><span>Il tuo quadro finanziario</span><b>€</b></div><div className="fin-chart"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div><div className="fin-chart-foot"><span>Analisi</span><b>Metodo · Trasparenza · Controllo</b></div></div><div className="fin-visual-pill"><b>01</b> Calcoli spiegati</div></div></section>
    <section className="fin-stats"><div><b>Personale</b><span>Stipendio, risparmio e patrimonio</span></div><div><b>Professionisti</b><span>Partita IVA e fiscalità</span></div><div><b>Imprese</b><span>Costi, investimenti e decisioni</span></div><div><b>Famiglie</b><span>Mutui, casa e mobilità</span></div></section>
    <section className="fin-tools" id="strumenti"><div className="fin-section-head"><div><span className="fin-eyebrow">CENTRO CALCOLI</span><h2>Da dove vuoi iniziare?</h2><p>Cerca uno strumento oppure esplora le aree della finanza.</p></div><div className="fin-search"><span>⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Es. rata mutuo, IVA, auto..." aria-label="Cerca un calcolatore"/></div></div>
      <div className="fin-category-list">{categories.map(c => <button key={c} className={category === c ? "is-active" : ""} onClick={() => setCategory(c)}>{c}</button>)}</div>
      <div className="fin-tool-grid">{filtered.map(t => <button className="fin-tool-card" key={t.id} onClick={() => setActive(t.id)}><span className="fin-tool-icon">{t.id === "mutuo" ? "⌂" : t.id === "interesse" ? "↗" : t.id === "auto" ? "◈" : "％"}</span><small>{t.category}</small><h3>{t.title}</h3><p>{t.description}</p><b>Apri calcolatore <span>→</span></b></button>)}</div>
      {filtered.length === 0 && <div className="fin-empty">Nessun calcolatore trovato in quest'area. Stiamo ampliando gli strumenti disponibili.</div>}
      <div className="fin-roadmap"><div><span className="fin-eyebrow">IN AMPLIAMENTO</span><h3>Un unico punto di riferimento per tutta la finanza.</h3><p>Le aree stipendio e busta paga, imposte e contributi, fiscalità dell'auto aziendale, pensione, immobili e investimenti saranno pubblicate solo dopo la verifica delle regole applicabili e delle fonti ufficiali.</p></div><span className="fin-roadmap-mark">+</span></div>
    </section>
    {selected && <div className="fin-modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setActive(null); }}><section className="fin-calculator" role="dialog" aria-modal="true" aria-labelledby="fin-calc-title"><div className="fin-calc-head"><div><span className="fin-eyebrow">{selected.category.toUpperCase()}</span><h2 id="fin-calc-title">{selected.title}</h2><p>{selected.description}</p></div><button className="fin-close" onClick={() => setActive(null)} aria-label="Chiudi">×</button></div>
      {active === "mutuo" && <div className="fin-calc-layout"><div className="fin-fields">{field("Capitale richiesto", principal, setPrincipal, "€")}{field("Tasso annuo nominale (TAN)", rate, setRate, "%")}{field("Durata", years, setYears, "anni", "1")}</div><div className="fin-calc-results"><span className="fin-eyebrow">RISULTATO DELLA SIMULAZIONE</span><strong className="fin-big-number">{money(mortgage.payment)}<small> / mese</small></strong>{result("Capitale finanziato", money(number(principal)))}{result("Totale delle rate", money(mortgage.total))}{result("Interessi complessivi", money(mortgage.interest), true)}<p>Calcolo con rate mensili costanti e tasso fisso, senza spese accessorie, assicurazioni, imposte o variazioni del tasso. Non è un'offerta bancaria.</p></div></div>}
      {active === "interesse" && <div className="fin-calc-layout"><div className="fin-fields">{field("Capitale iniziale", capital, setCapital, "€")}{field("Versamento mensile a fine mese", monthly, setMonthly, "€")}{field("Rendimento annuo ipotetico", returnRate, setReturnRate, "%")}{field("Durata", duration, setDuration, "anni", "1")}</div><div className="fin-calc-results"><span className="fin-eyebrow">VALORE FUTURO LORDO TEORICO</span><strong className="fin-big-number">{money(compound.total)}</strong>{result("Capitale versato", money(compound.paid))}{result("Crescita teorica", money(compound.gain), true)}<p>Ipotesi: rendimento annuo effettivo costante, convertito in tasso mensile equivalente, capitalizzazione mensile e versamenti a fine mese. Non considera tasse, costi, inflazione o oscillazioni dei mercati. Il rendimento non è garantito.</p></div></div>}
      {active === "auto" && <div className="fin-calc-layout"><div className="fin-fields">{field("Prezzo di acquisto", carPrice, setCarPrice, "€")}{field("Chilometri percorsi ogni anno", km, setKm, "km")}{field("Consumo medio", consumption, setConsumption, "l/100 km")}{field("Prezzo carburante", fuelPrice, setFuelPrice, "€/l")}{field("Assicurazione annua", insurance, setInsurance, "€")}{field("Bollo annuo", tax, setTax, "€")}{field("Manutenzione annua", maintenance, setMaintenance, "€")}{field("Anni di possesso", ownershipYears, setOwnershipYears, "anni", "1")}</div><div className="fin-calc-results"><span className="fin-eyebrow">COSTO STIMATO NEL PERIODO</span><strong className="fin-big-number">{money(car.total)}</strong>{result("Carburante annuo", money(car.fuel))}{result("Costi ricorrenti annui", money(car.annual))}{result("Media mensile dei costi ricorrenti", money(car.monthly), true)}<p>Stima semplificata: include prezzo d'acquisto e costi inseriti. Non considera svalutazione, finanziamento, parcheggi, pedaggi, pneumatici straordinari o valore residuo. Non calcola deducibilità e detraibilità fiscale aziendale.</p></div></div>}
      {active === "iva" && <div className="fin-calc-layout"><div className="fin-fields"><div className="fin-mode"><button className={vatMode === "extract" ? "selected" : ""} onClick={() => setVatMode("extract")}>Scorpora IVA</button><button className={vatMode === "add" ? "selected" : ""} onClick={() => setVatMode("add")}>Aggiungi IVA</button></div>{field(vatMode === "extract" ? "Importo IVA inclusa" : "Imponibile", vatGross, setVatGross, "€")}{field("Aliquota IVA", vatRate, setVatRate, "%")}</div><div className="fin-calc-results"><span className="fin-eyebrow">RIEPILOGO IVA</span><strong className="fin-big-number">{money(vat.total)}</strong>{result("Imponibile", money(vat.base))}{result("IVA", money(vat.iva), true)}{result("Totale", money(vat.total))}<p>Calcolo matematico sulla percentuale inserita. Verifica che l'aliquota selezionata sia effettivamente applicabile all'operazione: possono esistere aliquote diverse, esenzioni e regimi particolari.</p></div></div>}
      <div className="fin-calc-foot"><span>ⓘ Simulazione matematica: verifica sempre le condizioni del tuo caso concreto.</span><button onClick={() => setActive(null)}>Chiudi calcolatore</button></div>
    </section></div>}
    <section className="fin-method" id="metodo"><div><span className="fin-eyebrow">IL NOSTRO METODO</span><h2>La fiducia si costruisce<br/>con la trasparenza.</h2><p>Un risultato finanziario è utile solo se sai da dove arriva. Per questo distinguiamo i calcoli matematici dalle stime fiscali e dai dati di mercato.</p></div><div className="fin-method-list"><article><b>01</b><div><h3>Formula visibile</h3><p>Mostriamo le ipotesi matematiche e le voci che compongono il risultato.</p></div></article><article><b>02</b><div><h3>Fonti ufficiali</h3><p>Le regole fiscali e previdenziali devono riportare fonte, data di aggiornamento e ambito di applicazione.</p></div></article><article><b>03</b><div><h3>Nessuna falsa precisione</h3><p>Quando mancano dati o una regola non è stata verificata, lo dichiariamo e non presentiamo una stima come certezza.</p></div></article></div></section>
    <footer className="fin-footer"><a className="fin-brand fin-brand-light" href="/"><span className="fin-brand-mark">F</span><span><b>FINANZA CHIARA</b><small>Numeri chiari. Decisioni consapevoli.</small></span></a><div><a href="/chi-siamo">Chi siamo</a><a href="/fonti">Fonti</a><a href="/privacy">Privacy</a><a href="/termini">Termini</a></div><p>Gli strumenti forniscono simulazioni informative e non costituiscono consulenza finanziaria, fiscale o legale.</p></footer>
  </main>;
}
