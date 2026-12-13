"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import SiteShell from "../components/SiteShell";

type Sector = "Sanità" | "Poste e spedizioni" | "Banche e assicurazioni" | "Pubblica amministrazione" | "Casa e connettività";
type Task = { id: number; title: string; sector: Sector; detail: string; status: string; date: string; demo?: boolean };
const sectors: { name: Sector; icon: string; tone: string; hint: string }[] = [
  { name: "Sanità", icon: "✚", tone: "blue", hint: "Visite, esami e appuntamenti" },
  { name: "Poste e spedizioni", icon: "↗", tone: "violet", hint: "Sportelli, ritiri e consegne" },
  { name: "Banche e assicurazioni", icon: "▤", tone: "green", hint: "Pratiche, consulenze e scadenze" },
  { name: "Pubblica amministrazione", icon: "⌂", tone: "orange", hint: "Documenti e servizi pubblici" },
  { name: "Casa e connettività", icon: "⌁", tone: "pink", hint: "Utenze, tecnici e assistenza" },
];
const initialTasks: Task[] = [
  { id: 1, title: "Anticipare una visita", sector: "Sanità", detail: "Trovare una data precedente, mantenendo le preferenze impostate.", status: "Da configurare", date: "Esempio", demo: true },
  { id: 2, title: "Prenotare uno sportello", sector: "Poste e spedizioni", detail: "Individuare una fascia oraria comoda per un'operazione postale.", status: "Da configurare", date: "Esempio", demo: true },
  { id: 3, title: "Organizzare un intervento", sector: "Casa e connettività", detail: "Raccogliere disponibilità e informazioni per l'assistenza tecnica.", status: "Da configurare", date: "Esempio", demo: true },
];

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState("Tutte");
  const [title, setTitle] = useState("");
  const [sector, setSector] = useState<Sector>("Sanità");
  const [detail, setDetail] = useState("");
  const [created, setCreated] = useState(false);
  const visibleTasks = useMemo(() => filter === "Tutte" ? tasks : tasks.filter(t => t.sector === filter), [tasks, filter]);
  function createTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim()) return;
    setTasks(current => [{ id: Date.now(), title: title.trim(), sector, detail: detail.trim() || "Nessun dettaglio aggiunto.", status: "Bozza locale", date: "Appena creata" }, ...current]);
    setTitle(""); setDetail(""); setShowForm(false); setFilter("Tutte"); setCreated(true);
  }
  return <SiteShell title="Area di lavoro" description="Organizza le attività che vuoi portare a termine, da un unico spazio.">
    <div className="workspace-toolbar"><div><span className="workspace-overline">IL TUO WORKSPACE</span><h2>Buongiorno, <em>benvenuto.</em></h2><p>Quale attività vuoi toglierti dalla testa oggi?</p></div><button className="workspace-primary" onClick={() => { setShowForm(v => !v); setCreated(false); }}>{showForm ? "Chiudi" : "+ Nuova attività"}</button></div>
    {created && <div className="workspace-feedback">Attività aggiunta al workspace. È una bozza locale: nessuna operazione esterna è stata eseguita.</div>}
    {showForm && <form className="task-create-panel" onSubmit={createTask}><div className="task-form-head"><div><span className="workspace-overline">NUOVA RICHIESTA</span><h3>Descrivi il risultato che vuoi ottenere</h3></div><span className="draft-label">Bozza</span></div><label>Che cosa devi fare?<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Es. Trova un appuntamento per una visita" required maxLength={100}/></label><div className="task-form-grid"><label>Ambito<select value={sector} onChange={e=>setSector(e.target.value as Sector)}>{sectors.map(s=><option key={s.name}>{s.name}</option>)}</select></label><label>Dettagli e preferenze<textarea value={detail} onChange={e=>setDetail(e.target.value)} placeholder="Indica date, zona, orari o vincoli..." rows={3} maxLength={500}/></label></div><div className="task-form-foot"><span>Salvataggio dimostrativo nel browser, non sincronizzato.</span><button className="workspace-primary" type="submit">Aggiungi al workspace <b>→</b></button></div></form>}
    <div className="workspace-metrics"><article><span className="metric-icon blue">▣</span><div><small>Attività nel workspace</small><strong>{tasks.length.toString().padStart(2,"0")}</strong><span>Incluse le bozze dimostrative</span></div></article><article><span className="metric-icon violet">◷</span><div><small>Da configurare</small><strong>{tasks.filter(t=>t.status==="Da configurare"||t.status==="Bozza locale").length.toString().padStart(2,"0")}</strong><span>Nessuna automazione attiva</span></div></article><article><span className="metric-icon green">✓</span><div><small>Controllo</small><strong>100%</strong><span>Le azioni restano sotto la tua decisione</span></div></article></div>
    <div className="workspace-main-grid">
      <section className="workspace-panel" id="attivita"><div className="workspace-panel-head"><div><span className="workspace-overline">IL TUO ELENCO</span><h3>Attività</h3></div><span className="panel-count">{tasks.length} elementi</span></div><div className="task-filters"><button className={filter==="Tutte"?"selected":""} onClick={()=>setFilter("Tutte")}>Tutte</button>{sectors.map(s=><button key={s.name} className={filter===s.name?"selected":""} onClick={()=>setFilter(s.name)}>{s.name}</button>)}</div><div className="workspace-task-list">{visibleTasks.length===0 ? <div className="empty-workspace"><span>＋</span><b>Nessuna attività in questo ambito</b><small>Crea una nuova richiesta per iniziare.</small></div> : visibleTasks.map(task=><article className="workspace-task" key={task.id}><span className={"task-sector-icon "+sectors.find(s=>s.name===task.sector)?.tone}>{sectors.find(s=>s.name===task.sector)?.icon}</span><div className="task-copy"><div className="task-title-row"><b>{task.title}</b><span className="task-state">{task.status}</span></div><p>{task.detail}</p><small>{task.sector} <i>·</i> {task.date}{task.demo?" · Scenario di esempio":""}</small></div><button className="task-more" aria-label={"Rimuovi "+task.title} onClick={()=>setTasks(current=>current.filter(t=>t.id!==task.id))}>×</button></article>)}</div></section>
      <aside className="workspace-side-column"><section className="assistant-card"><div className="assistant-orb">✳</div><span className="workspace-overline">IL MOTORE DI SVOLTA</span><h3>Tu definisci il risultato.<br/><em>Noi progettiamo il percorso.</em></h3><p>Il prodotto è in costruzione. Stiamo definendo le integrazioni autorizzate e i controlli necessari prima di attivare qualsiasi operazione.</p><Link href="/piattaforma">Scopri come funzionerà <b>→</b></Link><span className="assistant-status"><i/> Automazioni non ancora attive</span></section><section className="sector-shortcuts"><div className="workspace-panel-head"><div><span className="workspace-overline">INIZIA DA UN AMBITO</span><h3>Scorciatoie</h3></div></div>{sectors.map(s=><button key={s.name} onClick={()=>{setSector(s.name);setShowForm(true);setCreated(false);}} className="sector-shortcut"><span className={"task-sector-icon "+s.tone}>{s.icon}</span><span><b>{s.name}</b><small>{s.hint}</small></span><i>↗</i></button>)}</section></aside>
    </div>
    <div className="workspace-bottom-note"><span>ⓘ</span><p><b>Anteprima prodotto trasparente.</b> Puoi creare e organizzare bozze in questa interfaccia. Collegamenti ai portali, esecuzione 24/7, prenotazioni e operazioni automatiche non sono ancora disponibili.</p></div>
  </SiteShell>;
}
