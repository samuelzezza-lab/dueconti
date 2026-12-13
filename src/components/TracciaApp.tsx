"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";

type AiSystem = { id: string; name: string; vendor: string; purpose: string; role: string; useCase: string; createdAt: string };
type Selection = { id: string; roleTitle: string; department: string; systemId: string; useCase: string; reviewer: string; createdAt: string };
type Review = { id: string; selectionId: string; candidateRef: string; aiSuggestion: string; humanDecision: string; reason: string; reviewer: string; createdAt: string };
type Workspace = { systems: AiSystem[]; selections: Selection[]; reviews: Review[]; checks: Record<string, boolean> };
const STORE_KEY = "tracciahr.workspace.v1";
const emptyWorkspace: Workspace = { systems: [], selections: [], reviews: [], checks: {} };
const checks = [
  ["inventory", "Inventario degli strumenti AI e delle finalità", "Registra ogni sistema, il fornitore e il processo in cui viene utilizzato."],
  ["scope", "Valutazione preliminare del caso d'uso", "Verifica se il sistema analizza, filtra o valuta candidature o persone."],
  ["vendor", "Documentazione e istruzioni del fornitore", "Conserva istruzioni, limiti noti, versione e contatto del fornitore."],
  ["criteria", "Criteri definiti prima della selezione", "Descrivi requisiti professionali pertinenti e verificabili prima di usare l'AI."],
  ["human", "Supervisione umana effettiva", "Indica chi controlla l'output e chi può ignorarlo o modificarlo."],
  ["logs", "Tracciabilità delle raccomandazioni e delle decisioni", "Registra riferimento pseudonimo, output, decisione umana, motivazione e data."],
  ["data", "Qualità e pertinenza dei dati", "Documenta controlli sui dati utilizzati e possibili distorsioni."],
  ["notice", "Informazioni e trasparenza verso i candidati", "Verifica quali comunicazioni sono dovute e registra quando sono state fornite."],
  ["roles", "Responsabilità e formazione", "Assegna responsabilità e registra la formazione pertinente del personale."],
  ["retention", "Conservazione, accessi e cancellazione", "Definisci tempi, autorizzazioni e procedure per i dati e i log."]
] as const;
const useCases = [
  "Filtraggio o valutazione delle candidature",
  "Ranking o matching dei candidati",
  "Supporto amministrativo: annunci o email",
  "Pianificazione di colloqui",
  "Altro / da valutare"
];
const nav = [
  { href: "/", label: "Panoramica", icon: "⌂" },
  { href: "/selezioni", label: "Selezioni", icon: "▤" },
  { href: "/registro-ai", label: "Registro AI", icon: "◈" },
  { href: "/controlli", label: "Controlli", icon: "✓" },
  { href: "/esportazioni", label: "Esportazioni", icon: "⇧" }
];
const stamp = () => new Date().toISOString();
const niceDate = (value: string) => new Date(value).toLocaleDateString("it-IT", { day: "2-digit", month: "short", year: "numeric" });
const uid = () => Math.random().toString(36).slice(2, 10);

function download(name: string, value: string, type = "application/json") {
  const blob = new Blob([value], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
function csvCell(value: string) { return '"' + String(value ?? "").replace(/"/g, '""') + '"'; }

export default function TracciaApp() {
  const pathname = usePathname() || "/";
  const [data, setData] = useState<Workspace>(emptyWorkspace);
  const [ready, setReady] = useState(false);
  const [systemName, setSystemName] = useState("");
  const [systemVendor, setSystemVendor] = useState("");
  const [systemPurpose, setSystemPurpose] = useState("");
  const [systemRole, setSystemRole] = useState("Utilizzatore (deployer)");
  const [systemUseCase, setSystemUseCase] = useState(useCases[0]);
  const [roleTitle, setRoleTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [selectionSystem, setSelectionSystem] = useState("");
  const [selectionUseCase, setSelectionUseCase] = useState(useCases[0]);
  const [reviewer, setReviewer] = useState("");
  const [reviewForms, setReviewForms] = useState<Record<string, { candidateRef: string; aiSuggestion: string; humanDecision: string; reason: string; reviewer: string }>>({});\n  const [scopeUseCase, setScopeUseCase] = useState(useCases[0]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Workspace>;
        setData({ systems: parsed.systems || [], selections: parsed.selections || [], reviews: parsed.reviews || [], checks: parsed.checks || {} });
      }
    } catch { /* Corrupt local data is ignored; the workspace remains usable. */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch { /* Browser storage may be full or disabled. */ }
    }
  }, [data, ready]);

  const reviewCount = data.reviews.length;
  const completedChecks = checks.filter(([id]) => data.checks[id]).length;
  const progress = Math.round((completedChecks / checks.length) * 100);\n  const scopeMayBeHighRisk = scopeUseCase.startsWith("Filtraggio") || scopeUseCase.startsWith("Ranking");
  const recentReviews = useMemo(() => [...data.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5), [data.reviews]);
  const currentTitle = pathname === "/" ? "Panoramica" :
    pathname === "/selezioni" ? "Selezioni" :
    pathname === "/registro-ai" ? "Registro AI" :
    pathname === "/controlli" ? "Controlli" :
    pathname === "/esportazioni" ? "Esportazioni" :
    pathname === "/piani" ? "Piani" :
    pathname === "/guida" ? "Guida" :
    pathname === "/fonti" ? "Fonti e metodo" :
    pathname === "/privacy" ? "Privacy" : "Termini";
  const active = pathname;

  function addSystem(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!systemName.trim()) return;
    const item: AiSystem = { id: uid(), name: systemName.trim(), vendor: systemVendor.trim() || "Non indicato", purpose: systemPurpose.trim() || "Da descrivere", role: systemRole, useCase: systemUseCase, createdAt: stamp() };
    setData(d => ({ ...d, systems: [item, ...d.systems] }));
    setSystemName(""); setSystemVendor(""); setSystemPurpose("");
  }
  function addSelection(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!roleTitle.trim() || !reviewer.trim()) return;
    const item: Selection = { id: uid(), roleTitle: roleTitle.trim(), department: department.trim() || "Non indicato", systemId: selectionSystem, useCase: selectionUseCase, reviewer: reviewer.trim(), createdAt: stamp() };
    setData(d => ({ ...d, selections: [item, ...d.selections] }));
    setRoleTitle(""); setDepartment(""); setReviewer(""); setSelectionSystem("");
  }
  function addReview(e: FormEvent<HTMLFormElement>, selection: Selection) {
    e.preventDefault();
    const form = reviewForms[selection.id];
    if (!form || !form.candidateRef.trim() || !form.reason.trim() || !form.reviewer.trim()) return;
    const item: Review = { id: uid(), selectionId: selection.id, candidateRef: form.candidateRef.trim(), aiSuggestion: form.aiSuggestion, humanDecision: form.humanDecision, reason: form.reason.trim(), reviewer: form.reviewer.trim(), createdAt: stamp() };
    setData(d => ({ ...d, reviews: [item, ...d.reviews] }));
    setReviewForms(v => ({ ...v, [selection.id]: { candidateRef: "", aiSuggestion: "Da verificare", humanDecision: "Da approfondire", reason: "", reviewer: form.reviewer } }));
  }
  function loadDemo() {
    const now = stamp();
    const system: AiSystem = { id: "demo-sistema", name: "Assistente screening demo", vendor: "Esempio dimostrativo", purpose: "Supporto alla lettura delle candidature", role: "Utilizzatore (deployer)", useCase: useCases[0], createdAt: now };
    const selection: Selection = { id: "demo-selezione", roleTitle: "Addetto customer care", department: "Esempio aziendale", systemId: system.id, useCase: useCases[0], reviewer: "Responsabile HR demo", createdAt: now };
    const review: Review = { id: "demo-review", selectionId: selection.id, candidateRef: "CAND-DEMO-001", aiSuggestion: "Da approfondire", humanDecision: "Colloquio", reason: "Esperienza pertinente verificata dalla persona responsabile. L'output AI non è stato seguito automaticamente.", reviewer: "Responsabile HR demo", createdAt: now };
    setData({ systems: [system], selections: [selection], reviews: [review], checks: { inventory: true, scope: true, vendor: true, criteria: true, human: true, logs: true } });
  }
  function clearWorkspace() {
    if (window.confirm("Vuoi cancellare tutti i dati salvati in questo browser? L'operazione non si può annullare.")) setData(emptyWorkspace);
  }
  function exportJson() {
    download("tracciahr-esportazione.json", JSON.stringify({ product: "TracciaHR", exportedAt: stamp(), workspace: data }, null, 2));
  }
  function exportCsv() {
    const rows = [["Data", "Selezione", "Riferimento pseudonimo", "Suggerimento AI", "Decisione umana", "Motivazione", "Revisore"]];
    for (const r of data.reviews) {
      const selection = data.selections.find(s => s.id === r.selectionId);
      rows.push([niceDate(r.createdAt), selection?.roleTitle || "Selezione rimossa", r.candidateRef, r.aiSuggestion, r.humanDecision, r.reason, r.reviewer]);
    }
    download("tracciahr-registro-decisioni.csv", "\uFEFF" + rows.map(row => row.map(csvCell).join(";")).join("\n"), "text/csv;charset=utf-8");
  }
  function setReviewField(selectionId: string, field: string, value: string) {
    setReviewForms(v => { const current = v[selectionId] || { candidateRef: "", aiSuggestion: "Da verificare", humanDecision: "Da approfondire", reason: "", reviewer: "" }; return { ...v, [selectionId]: { ...current, [field]: value } }; });
  }
  function toggleCheck(id: string) {
    setData(d => ({ ...d, checks: { ...d.checks, [id]: !d.checks[id] } }));
  }

  const isLegal = ["/privacy", "/termini", "/fonti", "/piani", "/guida"].includes(pathname);
  return (
    <div className="traccia-shell">
      <aside className="sidebar">
        <Link href="/" className="brand"><span className="brand-mark">T</span><span>traccia<span className="brand-accent">HR</span></span></Link>
        <div className="workspace-label"><span className="workspace-avatar">HR</span><span><b>Area di lavoro</b><small>Spazio locale</small></span><span className="chevron">⌄</span></div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="main-nav">{nav.map(item => <Link key={item.href} href={item.href} className={active === item.href ? "nav-link active" : "nav-link"}><span className="nav-icon">{item.icon}</span>{item.label}{active === item.href && <i className="nav-dot"/>}</Link>)}</nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note"><span className="note-icon">i</span><b>Un registro, non un selezionatore</b><p>TracciaHR non valuta i candidati e non prende decisioni al posto delle persone.</p></div>
          <div className="nav-caption">INFORMAZIONI</div>
          <Link className="small-nav" href="/guida">Guida rapida <span>↗</span></Link>
          <Link className="small-nav" href="/fonti">Fonti e metodo <span>↗</span></Link>
          <Link className="small-nav" href="/piani">Piani <span>↗</span></Link>
          <div className="sidebar-legal"><Link href="/privacy">Privacy</Link><Link href="/termini">Termini</Link></div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="crumb"><span>TracciaHR</span><b>/</b><strong>{currentTitle}</strong></div>
          <div className="top-actions"><span className="local-pill"><i/> Dati nel browser</span><span className="top-avatar">HR</span></div>
        </header>
        <main className="content">
          {!ready && <div className="loading-line">Apertura workspace…</div>}
          {ready && pathname === "/" && (
            <>
              <div className="page-intro"><div><div className="eyebrow">REGISTRO OPERATIVO PER L'AI NEL RECRUITING</div><h1>Le decisioni restano <em>umane.</em></h1><p>Documenta come vengono usati gli strumenti AI nelle selezioni, chi li supervisiona e perché la decisione finale è stata presa.</p></div><div className="intro-actions"><Link href="/selezioni" className="button-primary">Nuova selezione <span>＋</span></Link><button className="button-secondary" onClick={loadDemo}>Carica scenario demo</button></div></div>
              <div className="notice-strip"><span>✦</span><p><b>Progettato per il lavoro reale.</b> Registra strumenti, revisioni umane e motivazioni senza caricare CV o dati identificativi dei candidati.</p><Link href="/guida">Come funziona ↗</Link></div>
              <div className="stats-grid">
                <article className="stat-card"><span className="stat-icon blue">◈</span><div><small>Sistemi AI registrati</small><strong>{data.systems.length}</strong><span>Strumenti e finalità censiti</span></div></article>
                <article className="stat-card"><span className="stat-icon violet">▤</span><div><small>Processi di selezione</small><strong>{data.selections.length}</strong><span>Flussi documentati</span></div></article>
                <article className="stat-card"><span className="stat-icon green">✓</span><div><small>Revisioni umane</small><strong>{reviewCount}</strong><span>Decisioni con motivazione</span></div></article>
                <article className="stat-card"><span className="stat-icon amber">◎</span><div><small>Controlli registrati</small><strong>{completedChecks}/{checks.length}</strong><span>{progress}% checklist completata</span></div></article>
              </div>
              <div className="dashboard-grid">
                <section className="panel recent-panel"><div className="panel-heading"><div><span className="eyebrow">TRACCIABILITÀ</span><h2>Ultime revisioni</h2></div><Link href="/selezioni">Apri selezioni ↗</Link></div>
                  {recentReviews.length ? <div className="review-list">{recentReviews.map(r => <article className="review-row" key={r.id}><span className="review-avatar">HR</span><div className="review-copy"><b>{r.candidateRef}</b><p>{r.humanDecision} · {r.reason}</p><small>{data.selections.find(s=>s.id===r.selectionId)?.roleTitle || "Processo di selezione"} · {niceDate(r.createdAt)}</small></div><span className={r.aiSuggestion===r.humanDecision?"state-badge":"state-badge override"}>{r.aiSuggestion===r.humanDecision?"Concorde":"Verifica umana"}</span></article>)}</div> : <div className="empty-state"><span className="empty-icon">▤</span><b>Nessuna revisione registrata</b><p>Quando documenti una decisione umana, il registro apparirà qui.</p><Link href="/selezioni" className="text-link">Crea il primo processo →</Link></div>}
                </section>
                <section className="panel progress-panel"><div className="panel-heading"><div><span className="eyebrow">PREPARAZIONE</span><h2>Controlli operativi</h2></div><Link href="/controlli">Apri ↗</Link></div><div className="progress-ring" style={{"--progress": progress} as CSSProperties}><div><strong>{progress}%</strong><small>completato</small></div></div><p className="progress-caption">{completedChecks} di {checks.length} controlli segnati come completati.</p><Link href="/controlli" className="button-secondary full-button">Continua i controlli <span>→</span></Link><div className="small-disclaimer">La checklist è un supporto organizzativo, non una certificazione di conformità.</div></section>
              </div>
              <section className="timeline-card"><div><span className="eyebrow">ORIZZONTE NORMATIVO</span><h2>Preparati prima del 2027</h2><p>Le regole per i sistemi AI ad alto rischio dell'Allegato III, inclusi alcuni usi in selezione e gestione del personale, sono previste dal 2 dicembre 2027 secondo il calendario UE aggiornato. Non tutti gli usi dell'AI nel recruiting sono automaticamente ad alto rischio.</p><Link href="/fonti">Consulta le fonti ufficiali →</Link></div><div className="timeline-date"><strong>02</strong><span>DIC</span><b>2027</b><small>Data di applicazione prevista</small></div></section>
            </>
          )}

          {ready && pathname === "/selezioni" && (
            <>
              <PageHeader eyebrow="PROCESSI DI RECRUITING" title="Selezioni" description="Crea un registro per ogni posizione e aggiungi le revisioni umane senza archiviare CV o nomi."/>
              <section className="panel form-panel"><div className="panel-heading"><div><span className="eyebrow">NUOVO PROCESSO</span><h2>Registra una selezione</h2></div><span className="step-pill">01 / PROCESSO</span></div>
                <form onSubmit={addSelection} className="form-grid">
                  <label>Posizione / ruolo<input value={roleTitle} onChange={e=>setRoleTitle(e.target.value)} placeholder="Es. Addetto customer care" required maxLength={100}/></label>
                  <label>Reparto o funzione<input value={department} onChange={e=>setDepartment(e.target.value)} placeholder="Es. Customer operations" maxLength={80}/></label>
                  <label>Strumento AI utilizzato<select value={selectionSystem} onChange={e=>setSelectionSystem(e.target.value)}><option value="">Non ancora registrato</option>{data.systems.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
                  <label>Uso dell'AI nel processo<select value={selectionUseCase} onChange={e=>setSelectionUseCase(e.target.value)}>{useCases.map(x=><option key={x}>{x}</option>)}</select></label>
                  <label className="wide-field">Responsabile della revisione umana<input value={reviewer} onChange={e=>setReviewer(e.target.value)} placeholder="Ruolo o iniziali del responsabile" required maxLength={80}/></label>
                  <div className="wide-field form-foot"><p>Non inserire nomi, email, CV, dati sanitari o altre informazioni identificative dei candidati.</p><button className="button-primary" type="submit">Crea processo <span>→</span></button></div>
                </form>
              </section>
              {data.selections.length ? <div className="selection-stack">{data.selections.map(s=>{const system=data.systems.find(x=>x.id===s.systemId);const form=reviewForms[s.id]||{candidateRef:"",aiSuggestion:"Da verificare",humanDecision:"Da approfondire",reason:"",reviewer:s.reviewer};const reviews=data.reviews.filter(r=>r.selectionId===s.id);return <section className="panel selection-card" key={s.id}><div className="selection-top"><div><span className="eyebrow">{s.department}</span><h2>{s.roleTitle}</h2><p>{s.useCase} · {system?.name||"Strumento non collegato"} · {niceDate(s.createdAt)}</p></div><span className="step-pill">{reviews.length} revisioni</span></div><details className="review-details"><summary>＋ Registra una revisione umana</summary><form className="form-grid compact-form" onSubmit={e=>addReview(e,s)}><label>Riferimento pseudonimo<input value={form.candidateRef} onChange={e=>setReviewField(s.id,"candidateRef",e.target.value)} placeholder="Es. CAND-001" required maxLength={30}/></label><label>Suggerimento AI<select value={form.aiSuggestion} onChange={e=>setReviewField(s.id,"aiSuggestion",e.target.value)}><option>Da verificare</option><option>Avanti</option><option>Non avanti</option><option>Non applicabile</option></select></label><label>Decisione umana<select value={form.humanDecision} onChange={e=>setReviewField(s.id,"humanDecision",e.target.value)}><option>Da approfondire</option><option>Colloquio</option><option>Avanti</option><option>Non avanti</option><option>Secondo colloquio</option></select></label><label>Revisore<input value={form.reviewer} onChange={e=>setReviewField(s.id,"reviewer",e.target.value)} placeholder="Ruolo o iniziali" required maxLength={80}/></label><label className="wide-field">Motivazione della decisione umana<textarea value={form.reason} onChange={e=>setReviewField(s.id,"reason",e.target.value)} placeholder="Indica quali elementi professionali sono stati verificati dalla persona." required rows={3} maxLength={700}/></label><div className="wide-field form-foot"><p>Il riferimento deve essere pseudonimo: non usare il nome del candidato.</p><button className="button-primary" type="submit">Salva revisione</button></div></form></details>{reviews.length>0&&<div className="mini-review-list">{reviews.map(r=><div className="mini-review" key={r.id}><b>{r.candidateRef}</b><span>AI: {r.aiSuggestion}</span><span>Persona: {r.humanDecision}</span><small>{niceDate(r.createdAt)} · {r.reviewer}</small><p>{r.reason}</p></div>)}</div>}</section>})}</div>:<EmptyPanel title="Nessun processo ancora" text="Crea il primo processo di selezione per iniziare a registrare le revisioni umane."/>}
            </>
          )}

          {ready && pathname === "/registro-ai" && (
            <>
              <PageHeader eyebrow="INVENTARIO DEI SISTEMI" title="Registro AI" description="Un elenco leggibile degli strumenti utilizzati, delle finalità e del ruolo della tua organizzazione."/>
              <section className="panel form-panel"><div className="panel-heading"><div><span className="eyebrow">NUOVO STRUMENTO</span><h2>Aggiungi un sistema AI</h2></div></div><form className="form-grid" onSubmit={addSystem}><label>Nome dello strumento<input value={systemName} onChange={e=>setSystemName(e.target.value)} placeholder="Es. ATS con screening AI" required maxLength={100}/></label><label>Fornitore<input value={systemVendor} onChange={e=>setSystemVendor(e.target.value)} placeholder="Azienda o prodotto" maxLength={100}/></label><label>Ruolo della tua organizzazione<select value={systemRole} onChange={e=>setSystemRole(e.target.value)}><option>Utilizzatore (deployer)</option><option>Sviluppatore / fornitore (provider)</option><option>Da verificare</option></select></label><label>Uso principale<select value={systemUseCase} onChange={e=>setSystemUseCase(e.target.value)}>{useCases.map(x=><option key={x}>{x}</option>)}</select></label><label className="wide-field">Finalità e contesto<input value={systemPurpose} onChange={e=>setSystemPurpose(e.target.value)} placeholder="Per quale fase del processo viene usato?" maxLength={250}/></label><div className="wide-field form-foot"><p>La registrazione non determina da sola la classificazione giuridica del sistema.</p><button className="button-primary" type="submit">Aggiungi al registro <span>→</span></button></div></form></section>
              {data.systems.length ? <div className="system-grid">{data.systems.map(s=><article className="panel system-card" key={s.id}><div className="system-symbol">◈</div><span className="eyebrow">{s.role}</span><h2>{s.name}</h2><p>{s.purpose}</p><div className="system-meta"><span>Fornitore</span><b>{s.vendor}</b></div><div className="system-meta"><span>Uso dichiarato</span><b>{s.useCase}</b></div><small>Aggiunto il {niceDate(s.createdAt)}</small></article>)}</div>:<EmptyPanel title="Registro vuoto" text="Aggiungi il primo strumento AI usato nel processo di selezione."/>}
            </>
          )}

          {ready && pathname === "/controlli" && (
            <>
              <PageHeader eyebrow="CHECKLIST DI LAVORO" title="Controlli" description="Organizza le evidenze e le attività da verificare. Segna un punto solo quando è stato effettivamente svolto."/>
              <section className="panel scope-panel"><div className="panel-heading"><div><span className="eyebrow">ORIENTAMENTO INIZIALE</span><h2>Controlla il caso d'uso</h2></div><span className="step-pill">AI ACT · ALLEGATO III</span></div><label className="scope-label">Come viene usata l'AI nel processo?<select value={scopeUseCase} onChange={e=>setScopeUseCase(e.target.value)}>{useCases.map(x=><option key={x}>{x}</option>)}</select></label>{scopeMayBeHighRisk?<div className="notice-strip warning"><span>!</span><p><b>Possibile caso ad alto rischio.</b> Filtraggio, analisi o valutazione delle candidature possono rientrare nell'Allegato III, punto 4(a). Verifica funzione concreta, ruolo e normativa aggiornata con un professionista.</p><a href="https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-3" target="_blank" rel="noreferrer">Fonte UE ↗</a></div>:<div className="notice-strip"><span>i</span><p><b>Non automaticamente ad alto rischio.</b> Il solo supporto amministrativo o la pianificazione non fanno scattare automaticamente la categoria HR ad alto rischio. Conta la finalità e l'effetto reale del sistema.</p><a href="https://ai-act-service-desk.ec.europa.eu/en/employment-0" target="_blank" rel="noreferrer">Criteri UE ↗</a></div>}</section><div className="check-progress"><div><b>{completedChecks} di {checks.length} controlli completati</b><span>{progress}%</span></div><div className="bar-track"><i style={{width:progress+"%"}}/></div></div>
              <div className="check-list">{checks.map(([id,title,description],i)=><label className={data.checks[id]?"check-item done":"check-item"} key={id}><input type="checkbox" checked={!!data.checks[id]} onChange={()=>toggleCheck(id)}/><span className="custom-check">{data.checks[id]?"✓":String(i+1).padStart(2,"0")}</span><span className="check-copy"><b>{title}</b><small>{description}</small></span><span className="check-status">{data.checks[id]?"Completato":"Da verificare"}</span></label>)}</div>
              <div className="notice-strip warning"><span>!</span><p><b>Nota importante.</b> Questa lista è uno strumento organizzativo basato su fonti pubbliche. Non sostituisce la valutazione di un professionista, la documentazione tecnica del sistema o gli obblighi che dipendono dal tuo ruolo specifico.</p><Link href="/fonti">Fonti ↗</Link></div>
            </>
          )}

          {ready && pathname === "/esportazioni" && (
            <>
              <PageHeader eyebrow="PORTABILITÀ E CONTROLLO" title="Esportazioni" description="I dati restano nel browser. Puoi scaricarli in qualsiasi momento o stamparli per una revisione interna."/>
              <div className="export-grid"><article className="panel export-card"><span className="export-icon">⇩</span><h2>Workspace completo</h2><p>Esporta registro AI, selezioni, revisioni e checklist in un file JSON riutilizzabile per backup o trasferimento.</p><button className="button-primary" onClick={exportJson}>Scarica JSON <span>↓</span></button></article><article className="panel export-card"><span className="export-icon">▤</span><h2>Registro decisioni</h2><p>Scarica le revisioni umane in CSV, con riferimento pseudonimo, output AI, decisione e motivazione.</p><button className="button-secondary" onClick={exportCsv} disabled={!data.reviews.length}>Scarica CSV <span>↓</span></button></article><article className="panel export-card"><span className="export-icon">▧</span><h2>Stampa riepilogo</h2><p>Apri la finestra di stampa del browser e salva il riepilogo come PDF.</p><button className="button-secondary" onClick={()=>window.print()}>Stampa / PDF <span>↗</span></button></article></div>
              <section className="panel danger-panel"><div><span className="eyebrow">GESTIONE DATI LOCALI</span><h2>Cancella il workspace</h2><p>Rimuove dal browser tutti i sistemi, i processi, le revisioni e i controlli salvati. L'operazione non può essere annullata.</p></div><button className="button-danger" onClick={clearWorkspace}>Cancella tutti i dati</button></section>
              <div className="notice-strip"><span>i</span><p><b>Attenzione ai backup.</b> Il file esportato può contenere informazioni organizzative riservate. Conservalo in un luogo protetto e non inserire dati personali dei candidati.</p></div>
            </>
          )}

          {ready && pathname === "/guida" && <InfoPage eyebrow="PRIMI PASSI" title="Come usare TracciaHR" intro="Un registro leggero per rendere verificabile il controllo umano nei processi di selezione che utilizzano strumenti AI."><InfoStep n="01" title="Registra gli strumenti" text="Aggiungi ogni strumento AI, il fornitore, il suo scopo e il ruolo della tua organizzazione. Parti dal Registro AI."/><InfoStep n="02" title="Apri un processo di selezione" text="Crea una scheda per ogni posizione e indica in quale fase viene usato lo strumento. Non caricare CV o nomi."/><InfoStep n="03" title="Registra la revisione umana" text="Usa un riferimento pseudonimo, annota il suggerimento ricevuto, la decisione della persona e la motivazione professionale."/><InfoStep n="04" title="Completa i controlli ed esporta" text="Segna le attività effettivamente completate e scarica il registro quando serve una revisione interna."/><div className="notice-strip warning"><span>!</span><p><b>Limiti del prodotto.</b> TracciaHR non analizza CV, non assegna punteggi, non decide chi assumere, non certifica la conformità e non sostituisce i log generati dal sistema AI.</p></div></InfoPage>}

          {ready && pathname === "/piani" && <InfoPage eyebrow="ACCESSO AL PRODOTTO" title="Piani semplici, senza sorprese" intro="La versione attuale è un prototipo locale gratuito. I piani commerciali sono ipotesi da validare con i primi utilizzatori: non è possibile acquistare o attivare pagamenti da questa pagina."><div className="pricing-grid"><Pricing name="Pilot" price="Gratis" detail="Per testare il flusso" items={["Workspace nel browser","Registro strumenti AI","Processi e revisioni umane","Esportazione JSON e CSV"]}/><Pricing name="Studio" price="€29" detail="Ipotesi di prezzo mensile" items={["Più collaboratori","Workspace condiviso","Storico centralizzato","Promemoria e ruoli"]}/><Pricing name="Agenzia" price="€79" detail="Ipotesi di prezzo mensile" items={["Più team e clienti","Template per processo","Audit trail avanzato","Esportazioni per cliente"]}/></div><p className="muted-note">Prezzi indicativi non in vendita. Login, sincronizzazione cloud, inviti, pagamenti e notifiche non sono ancora attivi. Non viene addebitato alcun importo.</p></InfoPage>}

          {ready && pathname === "/fonti" && <InfoPage eyebrow="RICERCA E RIFERIMENTI" title="Fonti e metodo" intro="TracciaHR nasce dall'analisi di adozione dell'AI nelle risorse umane e del calendario europeo. Le fonti normative ufficiali prevalgono su articoli, blog e materiali commerciali."><h3 className="subheading">Perché questo problema è rilevante</h3><p>La ricerca 2025–26 dell'Osservatorio HR Innovation del Politecnico di Milano, riportata da Agenda Digitale, indica che il 60% delle direzioni HR intervistate usa AI nel processo di selezione, in aumento di 14 punti rispetto al 2025. È un campione di 155 direzioni HR: non va interpretato come una stima censuaria di tutte le aziende italiane.</p><p>La Commissione europea include tra i casi potenzialmente ad alto rischio gli strumenti destinati a reclutamento e selezione, come quelli che analizzano, filtrano o valutano candidature. Il calendario UE aggiornato indica il 2 dicembre 2027 per l'applicazione delle regole ai sistemi ad alto rischio dell'Allegato III. Non tutti gli usi dell'AI in ambito HR rientrano automaticamente in questa categoria.</p><h3 className="subheading">Mappa competitiva osservata</h3><p>Il mercato non è vuoto. Screened offre controlli e registri collegati al proprio prodotto di screening; Polarok propone valutazione e ranking dei candidati con audit trail; ActScope e Aurora Trust coprono la governance AI generale per PMI, con prezzi pubblicati rispettivamente da 39 e 49 euro al mese. Questi prodotti confermano che esiste una categoria pagante, ma non dimostrano da soli la domanda per un registro indipendente.</p><p>La nicchia da validare è un livello neutrale di tracciabilità e supervisione umana per piccole agenzie e team HR che usano strumenti diversi (ATS, suite HR e assistenti AI) e non vogliono sostituirli. TracciaHR non compete sullo screening: documenta il processo, la revisione umana e le evidenze. La differenziazione è un'ipotesi commerciale, da verificare con interviste e piloti paganti.</p><h3 className="subheading">Limiti della ricerca</h3><p>Ricerca desk aggiornata al 13 dicembre 2026, basata su 20 fonti distinte elencate qui sotto. I dati HR citati derivano da un campione di 155 direzioni HR e non sono una stima censuaria. Le pagine dei concorrenti sono fonti commerciali, non recensioni indipendenti. La ricerca web non può dimostrare l'assenza assoluta di concorrenti, né sostituire interviste con potenziali clienti.</p><h3 className="subheading">Riferimenti primari e di mercato</h3><ul className="source-list">
<li><a href="https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai" target="_blank" rel="noreferrer">1. Commissione europea — AI Act: calendario e categorie di rischio ↗</a></li>
<li><a href="https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng" target="_blank" rel="noreferrer">2. EUR-Lex — Testo consolidato del Regolamento (UE) 2024/1689 ↗</a></li>
<li><a href="https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-3" target="_blank" rel="noreferrer">3. AI Act Service Desk — Allegato III, sistemi ad alto rischio ↗</a></li>
<li><a href="https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-14" target="_blank" rel="noreferrer">4. AI Act Service Desk — Articolo 14, supervisione umana ↗</a></li>
<li><a href="https://ai-act-service-desk.ec.europa.eu/en/employment-0" target="_blank" rel="noreferrer">5. AI Act Service Desk — AI in reclutamento e gestione del personale ↗</a></li>
<li><a href="https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=LEGISSUM%3A4762484" target="_blank" rel="noreferrer">6. EUR-Lex — Sintesi ufficiale delle regole AI nell'UE ↗</a></li>
<li><a href="https://www.agendadigitale.eu/mercati-digitali/ai-nel-recruiting-come-la-usano-davvero-aziende-e-candidati-in-italia/" target="_blank" rel="noreferrer">7. Agenda Digitale / Osservatorio HR Innovation — AI nel recruiting 2025–26 ↗</a></li>
<li><a href="https://www.istat.it/comunicato-stampa/imprese-e-ict-anno-2025/" target="_blank" rel="noreferrer">8. ISTAT — Imprese e ICT, anno 2025 ↗</a></li>
<li><a href="https://ec.europa.eu/eurostat/web/interactive-publications/digitalisation-2026" target="_blank" rel="noreferrer">9. Eurostat — Digitalisation in Europe 2026 ↗</a></li>
<li><a href="https://www.oecd.org/en/publications/oecd-economic-surveys-italy-2026_539538b2-en.html" target="_blank" rel="noreferrer">10. OCSE — Economic Surveys: Italy 2026 ↗</a></li>
<li><a href="https://www.sdabocconi.it/en/sda-bocconi-insight/knowledge/we-have-crm-adoption-but-a-lot-of-work-remains-on-data/" target="_blank" rel="noreferrer">11. SDA Bocconi — Qualità dei dati e lavoro manuale nelle imprese italiane ↗</a></li>
<li><a href="https://www.wolterskluwer.com/en/news/cloud-and-outsourcing-offer-a-path-forward-for-italian-smes" target="_blank" rel="noreferrer">12. Wolters Kluwer — Future Ready Business, PMI italiane 2026 ↗</a></li>
<li><a href="https://www.osservatori.net/comunicato/digital-b2b/mercato-digital-b2b-italia/" target="_blank" rel="noreferrer">13. Osservatori Digital Innovation — Mercato Digital B2B Italia 2026 ↗</a></li>

<li><a href="https://www.ihireengineering.com/resourcecenter/employer/pages/the-state-of-online-recruiting-2026" target="_blank" rel="noreferrer">14. iHire — State of Online Recruiting 2026, benchmark internazionale ↗</a></li>
<li><a href="https://www.seekout.com/guides/ai-candidate-screening-software/" target="_blank" rel="noreferrer">15. SeekOut — Panorama degli strumenti AI per screening candidati ↗</a></li>
<li><a href="https://screened.io/ai-hiring-compliance" target="_blank" rel="noreferrer">16. Screened — Audit trail e controlli per AI hiring ↗</a></li>
<li><a href="https://polarok.com/" target="_blank" rel="noreferrer">17. Polarok — Candidate ranking e human sign-off ↗</a></li>
<li><a href="https://actscope.eu/eu-ai-act-compliance-for-smes" target="_blank" rel="noreferrer">18. ActScope — Software AI Act per PMI e prezzi pubblici ↗</a></li>
<li><a href="https://auroratrust.ai/pricing" target="_blank" rel="noreferrer">19. Aurora Trust — AI governance per PMI e piani pubblici ↗</a></li>
<li><a href="https://omidsaffari.com/blog/eu-ai-act" target="_blank" rel="noreferrer">20. Omid Saffari — Confronto di strumenti AI Act 2026 ↗</a></li>
</ul>
<p className="muted-note">Il confronto competitivo include prodotti direttamente o indirettamente adiacenti: non è una mappa esaustiva del mercato. Le fonti commerciali descrivono ciò che i fornitori dichiarano; le date e gli obblighi normativi sono verificati prioritariamente su Commissione europea e EUR-Lex.</p><div className="notice-strip warning"><span>!</span><p><b>Non è consulenza legale.</b> La classificazione dipende da finalità, funzione, contesto e ruolo dell'organizzazione. Le scadenze possono essere modificate da atti successivi: verifica sempre il testo ufficiale aggiornato e consulta un professionista.</p></div></InfoPage>}

          {ready && pathname === "/privacy" && <InfoPage eyebrow="INFORMATIVA SUL TRATTAMENTO" title="Privacy" intro="Versione preliminare per il prototipo TracciaHR. Le informazioni del workspace vengono salvate esclusivamente nel browser del dispositivo e non sono inviate a un database applicativo."><h3 className="subheading">1. Titolare del trattamento</h3><p><b>Titolare:</b> identità legale, indirizzo e recapito privacy da completare prima dell'apertura commerciale. Non viene inventata una partita IVA o una sede.</p><h3 className="subheading">2. Dati del workspace</h3><p>I dati inseriti in sistemi AI, processi, revisioni e checklist vengono salvati nella memoria locale del browser tramite localStorage. Il prototipo non dispone di account, sincronizzazione, caricamento documenti, analisi automatica dei CV, profilazione o invio di email. I dati non vengono trasmessi a un backend applicativo.</p><h3 className="subheading">3. Dati tecnici</h3><p>Come per ogni sito web, il provider di hosting e i servizi di rete possono trattare dati tecnici necessari a erogare e proteggere la connessione, come indirizzo IP, data e informazioni sul browser. I dettagli definitivi di fornitore, finalità, tempi di conservazione e contatti saranno completati prima del rilascio commerciale.</p><h3 className="subheading">4. Cookie e tracciamento</h3><p>Il prototipo non installa cookie di profilazione o strumenti pubblicitari e non integra analytics di terze parti. Le preferenze e i dati di lavoro restano nel browser.</p><h3 className="subheading">5. Dati da non inserire</h3><p>Non inserire nomi, email, numeri di telefono, CV, dati sanitari, categorie particolari di dati, note personali o informazioni che identifichino candidati. Usa esclusivamente codici pseudonimi e motivazioni professionali strettamente pertinenti.</p><h3 className="subheading">6. Conservazione e cancellazione</h3><p>I dati rimangono nel browser fino alla cancellazione manuale, alla rimozione dei dati del sito o al reset del workspace. Puoi esportare o cancellare il workspace dalla sezione Esportazioni. Se cancelli i dati del browser senza esportarli, non sarà possibile recuperarli.</p><h3 className="subheading">7. Diritti e contatti</h3><p>Prima dell'apertura commerciale saranno inseriti i recapiti del titolare e le istruzioni per esercitare i diritti previsti dal GDPR. Questa bozza non deve essere considerata un'informativa definitiva per la raccolta di dati personali.</p><p className="muted-note">Ultimo aggiornamento: 13 dicembre 2026 · Informativa preliminare, da completare prima di attivare account, sincronizzazione o pagamenti.</p></InfoPage>}

          {ready && pathname === "/termini" && <InfoPage eyebrow="CONDIZIONI D'USO" title="Termini di utilizzo" intro="Condizioni preliminari del prototipo TracciaHR. Non sono ancora condizioni di vendita di un servizio commerciale."><h3 className="subheading">1. Stato del servizio</h3><p>TracciaHR è un prototipo sperimentale, fornito gratuitamente e senza account. Le funzioni commerciali, la sincronizzazione cloud, i pagamenti, le notifiche e l'accesso multiutente non sono attivi.</p><h3 className="subheading">2. Funzioni e limiti</h3><p>Il prodotto consente di organizzare localmente un registro di strumenti AI, processi di selezione, revisioni umane e controlli operativi. Non analizza candidature, non assegna punteggi, non raccomanda assunzioni e non prende decisioni automatizzate.</p><h3 className="subheading">3. Nessuna consulenza o certificazione</h3><p>Contenuti, checklist, classificazioni indicative e scadenze hanno finalità esclusivamente informative e organizzative. Non costituiscono consulenza legale, HR, tecnica o di protezione dei dati e non attestano la conformità al Regolamento AI Act o ad altre norme.</p><h3 className="subheading">4. Responsabilità dell'utente</h3><p>L'utente deve verificare l'applicabilità delle norme al proprio caso, mantenere il controllo umano sulle decisioni e utilizzare dati minimizzati e pseudonimizzati. Non inserire dati personali o categorie particolari di candidati. Non usare il prototipo come archivio ufficiale o unico registro di conformità.</p><h3 className="subheading">5. Dati e backup</h3><p>I dati sono conservati nel browser del dispositivo. L'utente è responsabile di esportare i backup e proteggere i file scaricati. La cancellazione della memoria del browser può comportare la perdita definitiva dei dati.</p><h3 className="subheading">6. Disponibilità e modifiche</h3><p>Il prototipo può essere modificato, sospeso o reso indisponibile durante lo sviluppo. Non viene garantita continuità operativa, conservazione a lungo termine o assistenza con tempi di servizio definiti.</p><h3 className="subheading">7. Dati del gestore</h3><p>Identità legale, sede, partita IVA e recapiti del gestore saranno inseriti prima della commercializzazione. Non sono stati inventati dati societari.</p><p className="muted-note">Ultimo aggiornamento: 13 dicembre 2026 · Condizioni preliminari, non destinate alla vendita del servizio.</p></InfoPage>}

          {ready && !["/", "/selezioni", "/registro-ai", "/controlli", "/esportazioni", "/guida", "/piani", "/fonti", "/privacy", "/termini"].includes(pathname) && <EmptyPanel title="Pagina non trovata" text="La pagina richiesta non è disponibile."/>}
          <footer className="app-footer"><span>© {new Date().getFullYear()} TracciaHR · Prototipo</span><div><Link href="/fonti">Fonti</Link><Link href="/privacy">Privacy</Link><Link href="/termini">Termini</Link><Link href="/piani">Piani</Link></div><span>{isLegal ? "Informazioni preliminari" : "Dati salvati nel browser"}</span></footer>
        </main>
      </div>
    </div>
  );
}

function PageHeader({eyebrow,title,description}:{eyebrow:string;title:string;description:string}) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div></div>;
}
function EmptyPanel({title,text}:{title:string;text:string}) {
  return <section className="panel empty-panel"><span className="empty-icon">＋</span><h2>{title}</h2><p>{text}</p></section>;
}
function InfoPage({eyebrow,title,intro,children}:{eyebrow:string;title:string;intro:string;children:ReactNode}) {
  return <><PageHeader eyebrow={eyebrow} title={title} description={intro}/><section className="panel info-panel">{children}</section></>;
}
function InfoStep({n,title,text}:{n:string;title:string;text:string}) {
  return <article className="info-step"><span>{n}</span><div><h3>{title}</h3><p>{text}</p></div></article>;
}
function Pricing({name,price,detail,items}:{name:string;price:string;detail:string;items:string[]}) {
  return <article className="panel pricing-card"><span className="eyebrow">{name}</span><h3>{price}<small>{price.startsWith("€")?"/ mese":""}</small></h3><p>{detail}</p><ul>{items.map(x=><li key={x}>✓ {x}</li>)}</ul><span className="coming-soon">Non acquistabile ora</span></article>;
}
