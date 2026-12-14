"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";

type Status = "In attesa" | "Integrazione richiesta" | "Accettato" | "In ritardo";
type Handoff = {
  id: string;
  patient: string;
  origin: string;
  destination: string;
  service: string;
  owner: string;
  deadline: string;
  created: string;
  status: Status;
  note: string;
  events: { time: string; title: string; detail: string; kind: "system" | "action" | "alert" }[];
};

const seed: Handoff[] = [
  { id: "PT-2048", patient: "Paziente demo A", origin: "Ospedale San Marco", destination: "COT Distretto Centro", service: "Attivazione assistenza domiciliare", owner: "Team COT · Centro", deadline: "Oggi, 14:30", created: "Oggi, 09:12", status: "In attesa", note: "Piano di continuità inviato. In attesa di conferma formale della presa in carico.", events: [
    { time: "09:12", title: "Passaggio creato", detail: "Reparto dimissioni · Ospedale San Marco", kind: "system" },
    { time: "09:16", title: "Richiesta trasmessa", detail: "Destinatario: COT Distretto Centro", kind: "system" },
    { time: "09:17", title: "Consegna registrata", detail: "Il sistema ha registrato l'invio del pacchetto demo.", kind: "system" }
  ]},
  { id: "PT-2047", patient: "Paziente demo B", origin: "Ospedale San Marco", destination: "ADI Distretto Nord", service: "Valutazione assistenza domiciliare", owner: "Coordinamento ADI", deadline: "Oggi, 11:00", created: "Oggi, 08:42", status: "In ritardo", note: "La richiesta risulta consegnata, ma non è stata ancora accettata dal destinatario.", events: [
    { time: "08:42", title: "Passaggio creato", detail: "Reparto dimissioni · Ospedale San Marco", kind: "system" },
    { time: "08:49", title: "Richiesta trasmessa", detail: "Destinatario: ADI Distretto Nord", kind: "system" },
    { time: "11:01", title: "Scadenza superata", detail: "Nessuna conferma di presa in carico registrata.", kind: "alert" }
  ]},
  { id: "PT-2046", patient: "Paziente demo C", origin: "Ospedale San Marco", destination: "COT Distretto Ovest", service: "Continuità assistenziale territoriale", owner: "Team COT · Ovest", deadline: "Oggi, 16:00", created: "Ieri, 16:24", status: "Integrazione richiesta", note: "Il destinatario ha chiesto un'integrazione documentale prima di accettare il passaggio.", events: [
    { time: "16:24", title: "Passaggio creato", detail: "Reparto dimissioni · Ospedale San Marco", kind: "system" },
    { time: "16:28", title: "Richiesta trasmessa", detail: "Destinatario: COT Distretto Ovest", kind: "system" },
    { time: "09:05", title: "Integrazione richiesta", detail: "Serve conferma del recapito del referente territoriale.", kind: "alert" }
  ]},
  { id: "PT-2045", patient: "Paziente demo D", origin: "Ospedale San Marco", destination: "ADI Distretto Centro", service: "Avvio assistenza domiciliare", owner: "Coordinamento ADI", deadline: "Oggi, 10:00", created: "Ieri, 14:08", status: "Accettato", note: "La struttura destinataria ha confermato la presa in carico.", events: [
    { time: "14:08", title: "Passaggio creato", detail: "Reparto dimissioni · Ospedale San Marco", kind: "system" },
    { time: "14:12", title: "Richiesta trasmessa", detail: "Destinatario: ADI Distretto Centro", kind: "system" },
    { time: "08:31", title: "Presa in carico accettata", detail: "Conferma registrata dal Coordinamento ADI.", kind: "action" }
  ]}
];

const storageKey = "ponte.handoff.demo.v1";
const statusClass: Record<Status, string> = {
  "In attesa": "waiting",
  "Integrazione richiesta": "review",
  "Accettato": "accepted",
  "In ritardo": "late"
};

function initials(value: string) {
  return value.split(" ").filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase();
}

export default function FiloMed() {
  const [cases, setCases] = useState<Handoff[]>(seed);
  const [selectedId, setSelectedId] = useState("PT-2048");
  const [filter, setFilter] = useState<"Tutti" | Status>("Tutti");
  const [query, setQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showAsk, setShowAsk] = useState(false);
  const [toast, setToast] = useState("");
  const [ready, setReady] = useState(false);
  const [newPatient, setNewPatient] = useState("");
  const [newOrigin, setNewOrigin] = useState("Ospedale San Marco");
  const [newDestination, setNewDestination] = useState("COT Distretto Centro");
  const [newService, setNewService] = useState("Attivazione assistenza domiciliare");
  const [newDeadline, setNewDeadline] = useState("Oggi, 16:00");
  const [requestText, setRequestText] = useState("Confermare il referente operativo e la disponibilità alla presa in carico.");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Handoff[];
        if (Array.isArray(parsed) && parsed.length) setCases(parsed);
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(storageKey, JSON.stringify(cases));
  }, [cases, ready]);

  const selected = cases.find(item => item.id === selectedId) ?? cases[0];
  const visible = useMemo(() => cases.filter(item => {
    const matchesFilter = filter === "Tutti" || item.status === filter;
    const matchesQuery = (item.id + " " + item.patient + " " + item.origin + " " + item.destination + " " + item.service).toLowerCase().includes(query.toLowerCase());
    return matchesFilter && matchesQuery;
  }), [cases, filter, query]);

  const waiting = cases.filter(item => item.status === "In attesa").length;
  const late = cases.filter(item => item.status === "In ritardo").length;
  const accepted = cases.filter(item => item.status === "Accettato").length;

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }

  function addEvent(id: string, status: Status, title: string, detail: string, kind: "system" | "action" | "alert" = "action") {
    const now = new Intl.DateTimeFormat("it-IT", { hour: "2-digit", minute: "2-digit" }).format(new Date());
    setCases(current => current.map(item => item.id === id ? {
      ...item,
      status,
      events: [{ time: now, title, detail, kind }, ...item.events]
    } : item));
  }

  function acceptHandoff() {
    if (!selected) return;
    addEvent(selected.id, "Accettato", "Presa in carico accettata", "Conferma registrata dal destinatario · Demo locale.");
    notify("Presa in carico confermata nel prototipo.");
  }

  function askIntegration(event: FormEvent) {
    event.preventDefault();
    if (!selected || !requestText.trim()) return;
    addEvent(selected.id, "Integrazione richiesta", "Integrazione richiesta", requestText.trim());
    setShowAsk(false);
    notify("Richiesta di integrazione registrata.");
  }

  function simulateOverdue() {
    if (!selected) return;
    addEvent(selected.id, "In ritardo", "Scadenza superata", "Scenario simulato: il destinatario non ha confermato entro il termine.", "alert");
    notify("Scenario di ritardo simulato.");
  }

  function createHandoff(event: FormEvent) {
    event.preventDefault();
    if (!newPatient.trim()) return;
    const id = "PT-" + (2050 + cases.length);
    const item: Handoff = {
      id,
      patient: newPatient.trim(),
      origin: newOrigin,
      destination: newDestination,
      service: newService,
      owner: "Da assegnare",
      deadline: newDeadline,
      created: "Adesso",
      status: "In attesa",
      note: "Passaggio creato nel prototipo. In attesa di conferma del destinatario.",
      events: [
        { time: "Adesso", title: "Passaggio creato", detail: "Operatore dimissioni · Demo locale", kind: "system" },
        { time: "Adesso", title: "Richiesta pronta per l'invio", detail: "Nessuna integrazione esterna è collegata in questa demo.", kind: "system" }
      ]
    };
    setCases(current => [item, ...current]);
    setSelectedId(id);
    setFilter("Tutti");
    setQuery("");
    setShowCreate(false);
    setNewPatient("");
    notify("Nuovo passaggio creato.");
  }

  function resetDemo() {
    setCases(seed);
    setSelectedId("PT-2048");
    setFilter("Tutti");
    setQuery("");
    notify("Scenario demo ripristinato.");
  }

  function exportReport() {
    const rows = [["ID", "Paziente demo", "Origine", "Destinazione", "Servizio", "Stato", "Scadenza"], ...cases.map(item => [item.id, item.patient, item.origin, item.destination, item.service, item.status, item.deadline])];
    const csv = rows.map(row => row.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(";")).join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "ponte-report-demo.csv";
    anchor.click();
    URL.revokeObjectURL(url);
    notify("Report demo esportato.");
  }

  if (!selected) return null;

  return (
    <div className="pt-shell">
      <aside className="pt-sidebar">
        <a className="pt-brand" href="#"><span className="pt-brand-mark">P</span><span>ponte<span>.</span></span></a>
        <div className="pt-workspace"><span className="pt-workspace-icon">OS</span><div><b>Ospedale San Marco</b><small>Unità dimissioni · Demo</small></div><span className="pt-chevron">⌄</span></div>
        <div className="pt-nav-label">CONTROL ROOM</div>
        <button className="pt-nav active"><span>◫</span>Panoramica</button>
        <button className="pt-nav" onClick={() => { setFilter("Tutti"); setQuery(""); }}><span>⇄</span>Passaggi di cura <i>{cases.length}</i></button>
        <button className="pt-nav" onClick={() => setFilter("In ritardo")}><span>◷</span>Eccezioni e ritardi {late > 0 && <i className="hot">{late}</i>}</button>
        <button className="pt-nav" onClick={exportReport}><span>▤</span>Esporta report</button>
        <div className="pt-sidebar-bottom"><div className="pt-shield">✓</div><b>Tracciabilità operativa</b><p>Ogni passaggio ha un destinatario, uno stato e una cronologia delle conferme.</p><span className="pt-demo-tag">AMBIENTE DIMOSTRATIVO</span></div>
        <div className="pt-profile"><span className="pt-profile-avatar">DR</span><div><b>Direzione sanitaria</b><small>Workspace demo</small></div><span>···</span></div>
      </aside>

      <main className="pt-main">
        <header className="pt-topbar">
          <div className="pt-breadcrumb">Continuità assistenziale <span>/</span> <b>Control room</b></div>
          <div className="pt-top-actions"><span className="pt-live"><i/> DEMO LOCALE</span><button onClick={resetDemo}>Ripristina demo</button><span className="pt-top-avatar">DR</span></div>
        </header>

        <div className="pt-content">
          <div className="pt-demo-warning"><span>DATI FITTIZI</span><p>Prototipo interattivo: i dati restano in questo browser. Non inserire informazioni sanitarie o identificative reali.</p></div>

          <section className="pt-heading">
            <div><div className="pt-eyebrow">IL PERCORSO NON SI FERMA ALLA DIMISSIONE</div><h1>Il passaggio è completo<br/><em>solo quando qualcuno lo accetta.</em></h1><p>Una control room per rendere visibili consegna, presa in carico, richieste di integrazione e ritardi tra ospedale e territorio.</p></div>
            <div className="pt-heading-actions"><button className="pt-button secondary" onClick={exportReport}>↓ Esporta dati</button><button className="pt-button primary" onClick={() => setShowCreate(true)}>＋ Nuovo passaggio</button></div>
          </section>

          <section className="pt-metrics">
            <button className="pt-metric" onClick={() => setFilter("In attesa")}><span className="pt-metric-icon blue">⇄</span><span className="pt-metric-label">In attesa di accettazione</span><strong>{waiting}</strong><small>Consegnati, non ancora presi in carico <b>→</b></small></button>
            <button className="pt-metric" onClick={() => setFilter("In ritardo")}><span className="pt-metric-icon red">◷</span><span className="pt-metric-label">Oltre la scadenza</span><strong>{late}</strong><small>Richiedono verifica operativa <b>→</b></small></button>
            <button className="pt-metric" onClick={() => setFilter("Accettato")}><span className="pt-metric-icon green">✓</span><span className="pt-metric-label">Presa in carico confermata</span><strong>{accepted}</strong><small>Passaggi con conferma registrata <b>→</b></small></button>
            <div className="pt-metric-insight"><span className="pt-insight-icon">✳</span><div><b>La differenza è nella conferma.</b><p>“Inviato” non significa “preso in carico”. PONTE separa i due eventi e rende visibili i passaggi ancora aperti.</p></div></div>
          </section>

          <section className="pt-board">
            <div className="pt-board-list">
              <div className="pt-board-head"><div><div className="pt-eyebrow">MONITORAGGIO OPERATIVO</div><h2>Passaggi di cura</h2></div><span className="pt-total">{visible.length} RECORD</span></div>
              <div className="pt-filters"><div className="pt-filter-tabs">{(["Tutti", "In attesa", "In ritardo", "Accettato"] as const).map(item => <button key={item} className={filter === item ? "selected" : ""} onClick={() => setFilter(item)}>{item}</button>)}</div><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Cerca ID, struttura…"/></div>
              <div className="pt-list-head"><span>PAZIENTE / RIFERIMENTO</span><span>DESTINAZIONE</span><span>STATO</span></div>
              <div className="pt-records">
                {visible.map(item => <button key={item.id} className={"pt-record " + (selectedId === item.id ? "chosen" : "")} onClick={() => setSelectedId(item.id)}>
                  <span className="pt-record-person"><i>{initials(item.patient)}</i><span><b>{item.patient}</b><small>{item.id} · {item.service}</small></span></span>
                  <span className="pt-record-destination"><b>{item.destination}</b><small>Da {item.origin}</small></span>
                  <span className={"pt-status " + statusClass[item.status]}>{item.status}</span>
                </button>)}
                {visible.length === 0 && <div className="pt-empty">Nessun passaggio corrisponde ai filtri selezionati.</div>}
              </div>
              <div className="pt-board-foot"><span>Ambiente demo · nessun invio esterno</span><button onClick={() => { setFilter("Tutti"); setQuery(""); }}>Mostra tutti ↗</button></div>
            </div>

            <aside className="pt-detail">
              <div className="pt-detail-top"><div><div className="pt-eyebrow">SCHEDA PASSAGGIO</div><span className="pt-reference">{selected.id}</span></div><span className={"pt-status " + statusClass[selected.status]}>{selected.status}</span></div>
              <h3>{selected.patient}</h3><p className="pt-detail-service">{selected.service}</p>
              <div className="pt-route">
                <div className="pt-route-node done"><i>1</i><span><b>{selected.origin}</b><small>Passaggio preparato · {selected.created}</small></span></div>
                <div className={"pt-route-line " + (selected.status === "Accettato" ? "done" : "")}></div>
                <div className={"pt-route-node " + (selected.status === "Accettato" ? "done" : selected.status === "In ritardo" ? "late" : "current")}><i>{selected.status === "Accettato" ? "✓" : "2"}</i><span><b>{selected.destination}</b><small>{selected.status === "Accettato" ? "Presa in carico confermata" : selected.status === "Integrazione richiesta" ? "In attesa di integrazione" : selected.status === "In ritardo" ? "Conferma non ricevuta entro la scadenza" : "In attesa di conferma del destinatario"}</small></span></div>
              </div>
              <div className="pt-deadline"><span>SCADENZA OPERATIVA</span><b className={selected.status === "In ritardo" ? "late-text" : ""}>◷ {selected.deadline}</b><small>Scadenza dimostrativa, non collegata a un sistema reale.</small></div>
              <div className="pt-detail-meta"><div><small>RESPONSABILE</small><b>{selected.owner}</b></div><div><small>ORIGINE</small><b>{selected.origin}</b></div></div>
              <div className="pt-note"><b>Nota del passaggio</b><p>{selected.note}</p></div>
              <div className="pt-actions">
                {selected.status !== "Accettato" && <button className="pt-button primary full" onClick={acceptHandoff}>✓ Registra presa in carico</button>}
                {selected.status !== "Accettato" && <button className="pt-button secondary full" onClick={() => setShowAsk(true)}>↗ Richiedi integrazione</button>}
                {selected.status === "In attesa" && <button className="pt-simulate" onClick={simulateOverdue}>Simula mancata risposta / ritardo</button>}
                {selected.status === "Accettato" && <div className="pt-confirmed">✓ Conferma di presa in carico registrata</div>}
              </div>
              <div className="pt-history"><div className="pt-history-head"><b>Cronologia verificabile</b><span>{selected.events.length} EVENTI</span></div>{selected.events.map((event, index) => <div className="pt-event" key={event.time + event.title + index}><i className={event.kind}>{event.kind === "alert" ? "!" : event.kind === "action" ? "✓" : "·"}</i><span><b>{event.title}</b><small>{event.detail}</small></span><time>{event.time}</time></div>)}</div>
            </aside>
          </section>

          <footer className="pt-footer"><span>PONTE · PROTOTIPO DI WORKFLOW</span><span>Demo locale · Stati e cronologia modificabili solo in questo browser</span></footer>
        </div>
      </main>

      {showCreate && <div className="pt-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setShowCreate(false); }}><form className="pt-modal" onSubmit={createHandoff}><div className="pt-modal-head"><div><div className="pt-eyebrow">NUOVO FLUSSO</div><h2>Crea un passaggio di cura</h2></div><button type="button" onClick={() => setShowCreate(false)}>×</button></div><p>Registra il destinatario e la scadenza entro cui attendere una conferma. Tutto resta nella demo locale.</p><label>Riferimento paziente demo<input value={newPatient} onChange={event => setNewPatient(event.target.value)} placeholder="Es. Paziente demo E" required/></label><div className="pt-modal-grid"><label>Struttura di origine<select value={newOrigin} onChange={event => setNewOrigin(event.target.value)}><option>Ospedale San Marco</option><option>Ospedale Santa Lucia</option><option>Presidio Nord</option></select></label><label>Destinatario<select value={newDestination} onChange={event => setNewDestination(event.target.value)}><option>COT Distretto Centro</option><option>COT Distretto Nord</option><option>COT Distretto Ovest</option><option>ADI Distretto Centro</option><option>ADI Distretto Nord</option><option>Medico di medicina generale</option></select></label></div><label>Tipo di attivazione<select value={newService} onChange={event => setNewService(event.target.value)}><option>Attivazione assistenza domiciliare</option><option>Valutazione assistenza domiciliare</option><option>Continuità assistenziale territoriale</option><option>Follow-up territoriale</option></select></label><label>Scadenza operativa<select value={newDeadline} onChange={event => setNewDeadline(event.target.value)}><option>Oggi, 14:00</option><option>Oggi, 16:00</option><option>Domani, 09:00</option><option>Domani, 12:00</option></select></label><div className="pt-modal-actions"><button type="button" className="pt-button secondary" onClick={() => setShowCreate(false)}>Annulla</button><button className="pt-button primary">Crea passaggio →</button></div></form></div>}

      {showAsk && <div className="pt-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setShowAsk(false); }}><form className="pt-modal compact" onSubmit={askIntegration}><div className="pt-modal-head"><div><div className="pt-eyebrow">AZIONE SUL PASSAGGIO {selected.id}</div><h2>Richiedi un'integrazione</h2></div><button type="button" onClick={() => setShowAsk(false)}>×</button></div><p>La richiesta viene aggiunta alla cronologia demo e il passaggio cambia stato.</p><label>Informazione da integrare<textarea value={requestText} onChange={event => setRequestText(event.target.value)} rows={4}/></label><div className="pt-modal-actions"><button type="button" className="pt-button secondary" onClick={() => setShowAsk(false)}>Annulla</button><button className="pt-button primary">Registra richiesta</button></div></form></div>}

      {toast && <div className="pt-toast" role="status">{toast}</div>}
    </div>
  );
}
