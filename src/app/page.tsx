"use client";

import { useMemo, useState } from "react";
import "./operator.css";

type Department = "Tutti" | "Clinic Ops" | "Incasso" | "Buyer";
type Task = { id: number; department: Exclude<Department, "Tutti">; title: string; detail: string; status: "In corso" | "Da approvare" | "Completata"; time: string };

const initialTasks: Task[] = [
  { id: 1, department: "Incasso", title: "Verifica fatture in scadenza", detail: "Controllo amministrativo su dati dimostrativi", status: "In corso", time: "09:15" },
  { id: 2, department: "Buyer", title: "Confronto preventivi fornitore", detail: "3 offerte caricate · nessun ordine effettuato", status: "Da approvare", time: "10:20" },
  { id: 3, department: "Clinic Ops", title: "Checklist pre-prestazione", detail: "Verifica della sola documentazione amministrativa", status: "In corso", time: "11:05" },
  { id: 4, department: "Incasso", title: "Bozza promemoria pagamento", detail: "Messaggio pronto · invio non eseguito", status: "Da approvare", time: "11:40" },
];

const departments = [
  { name: "Clinic Ops" as const, icon: "✚", label: "Back office per studi sanitari", description: "Checklist amministrative, documenti richiesti e pratiche incomplete.", items: ["Checklist per prestazione", "Richieste di integrazione", "Riepiloghi amministrativi"], tone: "mint" },
  { name: "Incasso" as const, icon: "€", label: "Gestione delle fatture da incassare", description: "Scadenze, riconciliazioni assistite e bozze di sollecito.", items: ["Importazione CSV", "Scadenzario", "Bozze di comunicazione"], tone: "blue" },
  { name: "Buyer" as const, icon: "↗", label: "Ufficio acquisti digitale", description: "Richieste di preventivo, confronto offerte e proposte d'ordine.", items: ["Richieste di acquisto", "Confronto preventivi", "Approvazione ordini"], tone: "violet" },
];

export default function HomePage() {
  const [active, setActive] = useState<Department>("Tutti");
  const [tasks, setTasks] = useState(initialTasks);
  const [selected, setSelected] = useState<number | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDepartment, setNewDepartment] = useState<Exclude<Department, "Tutti">>("Incasso");
  const [notice, setNotice] = useState("Ambiente dimostrativo: nessuna email, fattura, pratica sanitaria o ordine reale viene elaborato.");
  const visibleTasks = useMemo(() => tasks.filter((task) => active === "Tutti" || task.department === active), [tasks, active]);
  const pending = tasks.filter((task) => task.status === "Da approvare").length;

  function updateTask(id: number, status: Task["status"]) {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, status } : task));
    setSelected(null);
    setNotice(status === "Completata" ? "Modifica applicata soltanto ai dati dimostrativi." : "Stato aggiornato soltanto nella demo.");
  }

  function addTask() {
    if (!newTitle.trim()) return;
    setTasks((current) => [{ id: Math.max(0, ...current.map((task) => task.id)) + 1, department: newDepartment, title: newTitle.trim(), detail: "Attività dimostrativa creata manualmente", status: "In corso", time: "Adesso" }, ...current]);
    setNewTitle("");
    setShowNew(false);
    setActive("Tutti");
    setNotice("Attività aggiunta alla demo. Non è stato avviato alcun processo esterno.");
  }

  return (
    <main className="op-shell">
      <aside className="op-sidebar">
        <a className="op-brand" href="#" aria-label="Operator home"><span className="op-brand-mark">O</span><span>operator<span className="op-brand-dot">.</span></span></a>
        <div className="op-workspace-label">WORKSPACE</div>
        <button className={active === "Tutti" ? "op-nav active" : "op-nav"} onClick={() => setActive("Tutti")}><span>▦</span> Panoramica</button>
        <div className="op-workspace-label">REPARTI</div>
        {departments.map((dept) => <button key={dept.name} className={active === dept.name ? "op-nav active" : "op-nav"} onClick={() => setActive(dept.name)}><span>{dept.icon}</span>{dept.name}</button>)}
        <div className="op-workspace-label">CONTROLLO</div>
        <button className="op-nav" onClick={() => { setActive("Tutti"); setNotice("La coda approvazioni è mostrata nella panoramica."); }}><span>◷</span> Approvazioni <b className="op-nav-count">{pending}</b></button>
        <button className="op-nav" onClick={() => setNotice("Il registro completo sarà collegato al backend prima dell'uso reale.")}><span>☷</span> Registro attività</button>
        <div className="op-sidebar-bottom"><div className="op-avatar">D</div><div><b>Demo workspace</b><small>Account dimostrativo</small></div><span className="op-more">···</span></div>
      </aside>

      <section className="op-main">
        <header className="op-topbar">
          <div className="op-breadcrumb">Workspace <span>/</span> {active === "Tutti" ? "Panoramica" : active}</div>
          <div className="op-top-actions"><span className="op-demo-pill"><i/> DEMO</span><button className="op-help" onClick={() => setNotice("In questa demo tutte le azioni restano locali e non contattano servizi esterni.")}>Guida</button><div className="op-user">D</div></div>
        </header>

        <div className="op-content">
          <div className="op-welcome-row">
            <div><div className="op-eyebrow">IL TUO OPERATORE AZIENDALE</div><h1>{active === "Tutti" ? <>Il lavoro procede.<br/><em>Tu mantieni il controllo.</em></> : active}</h1><p>Un unico centro operativo per attività amministrative, acquisti e processi di studio.</p></div>
            <button className="op-primary" onClick={() => setShowNew(true)}>＋ Nuova attività</button>
          </div>

          <div className="op-notice"><span>ⓘ</span><p>{notice}</p><button aria-label="Chiudi avviso" onClick={() => setNotice("")}>×</button></div>

          <div className="op-metrics">
            <article className="op-metric"><div className="op-metric-label">ATTIVITÀ DIMOSTRATIVE</div><strong>{tasks.length.toString().padStart(2, "0")}</strong><small>Nel workspace locale</small><span className="op-metric-icon">▦</span></article>
            <article className="op-metric"><div className="op-metric-label">DA APPROVARE</div><strong>{pending.toString().padStart(2, "0")}</strong><small>Richiedono controllo umano</small><span className="op-metric-icon amber">◷</span></article>
            <article className="op-metric"><div className="op-metric-label">REPARTI</div><strong>03</strong><small>Moduli della piattaforma</small><span className="op-metric-icon violet">⌘</span></article>
          </div>

          {active === "Tutti" && <section className="op-section">
            <div className="op-section-heading"><div><div className="op-eyebrow">PIATTAFORMA</div><h2>I tuoi reparti</h2></div><span className="op-muted">Seleziona un reparto per vedere le attività</span></div>
            <div className="op-department-grid">
              {departments.map((dept) => <button key={dept.name} className="op-department-card" onClick={() => setActive(dept.name)}><div className={"op-dept-icon " + dept.tone}>{dept.icon}</div><div className="op-dept-arrow">↗</div><h3>{dept.name}</h3><b>{dept.label}</b><p>{dept.description}</p><div className="op-chip-row">{dept.items.map((item) => <span key={item}>{item}</span>)}</div></button>)}
            </div>
          </section>}

          <section className="op-section">
            <div className="op-section-heading"><div><div className="op-eyebrow">CENTRALE OPERATIVA</div><h2>{active === "Tutti" ? "Attività recenti" : "Attività del reparto"}</h2></div><div className="op-filter">{(["Tutti", "Clinic Ops", "Incasso", "Buyer"] as Department[]).map((filter) => <button key={filter} className={active === filter ? "selected" : ""} onClick={() => setActive(filter)}>{filter}</button>)}</div></div>
            <div className="op-task-list">
              {visibleTasks.length === 0 && <div className="op-empty">Nessuna attività in questo reparto. Puoi crearne una dimostrativa.</div>}
              {visibleTasks.map((task) => <article className="op-task" key={task.id}><div className={"op-task-symbol " + (task.department === "Clinic Ops" ? "mint" : task.department === "Buyer" ? "violet" : "blue")}>{task.department === "Clinic Ops" ? "✚" : task.department === "Buyer" ? "↗" : "€"}</div><div className="op-task-copy"><div><b>{task.title}</b><span className="op-task-dept">{task.department}</span></div><p>{task.detail}</p></div><span className="op-task-time">{task.time}</span><span className={"op-status " + (task.status === "Da approvare" ? "pending" : task.status === "Completata" ? "done" : "running")}>{task.status}</span><button className="op-row-action" onClick={() => setSelected(task.id)}>Apri <span>→</span></button></article>)}
            </div>
          </section>

          <section className="op-bottom-grid">
            <article className="op-panel"><div className="op-section-heading"><div><div className="op-eyebrow">GOVERNANCE</div><h2>Controllo delle azioni</h2></div><span className="op-shield">✓</span></div><div className="op-control-line"><span>Invio comunicazioni</span><b>Richiede approvazione</b></div><div className="op-control-line"><span>Emissione ordini</span><b>Richiede approvazione</b></div><div className="op-control-line"><span>Modifiche a dati amministrativi</span><b>Verifica richiesta</b></div><div className="op-control-line"><span>Dati sanitari e clinici</span><b className="blocked">Non abilitati nella demo</b></div></article>
            <article className="op-panel op-agent-panel"><div className="op-agent-orb">✳</div><div><div className="op-eyebrow">OPERATORE</div><h2>Motore AI non ancora collegato</h2><p>La base di sicurezza, le istruzioni e i test sono in preparazione. Il modello AI e le integrazioni non sono ancora collegati: nessun dato reale viene acquisito.</p><span className="op-setup-label">POLICY PREPARATE · MODELLO NON COLLEGATO</span></div></article>
          </section>
          <footer className="op-footer">Operator · Ambiente dimostrativo · Dati fittizi · Nessun processo aziendale reale viene eseguito.</footer>
        </div>
      </section>

      {selected !== null && <div className="op-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}><section className="op-modal"><button className="op-modal-close" onClick={() => setSelected(null)}>×</button><div className="op-eyebrow">DETTAGLIO ATTIVITÀ</div>{(() => { const task = tasks.find((item) => item.id === selected); if (!task) return null; return <><h2>{task.title}</h2><p>{task.detail}</p><div className="op-modal-meta"><span>{task.department}</span><span>{task.time}</span><span className={"op-status " + (task.status === "Da approvare" ? "pending" : task.status === "Completata" ? "done" : "running")}>{task.status}</span></div><div className="op-modal-note">Questa è un'azione simulata. Non verranno inviate email, effettuati pagamenti o trasmessi dati a terzi.</div><div className="op-modal-actions"><button className="op-secondary" onClick={() => setSelected(null)}>Chiudi</button>{task.status === "Da approvare" ? <button className="op-primary" onClick={() => updateTask(task.id, "Completata")}>Conferma nella demo</button> : <button className="op-primary" onClick={() => updateTask(task.id, "Completata")}>Segna completata</button>}</div></>; })()}</section></div>}

      {showNew && <div className="op-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowNew(false); }}><section className="op-modal"><button className="op-modal-close" onClick={() => setShowNew(false)}>×</button><div className="op-eyebrow">NUOVA ATTIVITÀ DIMOSTRATIVA</div><h2>Crea un incarico</h2><p>L'incarico verrà aggiunto soltanto a questa sessione demo.</p><label className="op-field">Reparto<select value={newDepartment} onChange={(event) => setNewDepartment(event.target.value as Exclude<Department, "Tutti">)}><option>Incasso</option><option>Buyer</option><option>Clinic Ops</option></select></label><label className="op-field">Descrizione<input autoFocus value={newTitle} onChange={(event) => setNewTitle(event.target.value)} placeholder="Es. Verificare preventivo fornitore"/></label><div className="op-modal-actions"><button className="op-secondary" onClick={() => setShowNew(false)}>Annulla</button><button className="op-primary" disabled={!newTitle.trim()} onClick={addTask}>Crea attività</button></div></section></div>}
    </main>
  );
}
