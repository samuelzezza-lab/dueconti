"use client";

import { useMemo, useState } from "react";

type Tab = "home" | "finder" | "recovery";
type Activity = { id:number; title:string; kind:string; date:string; done:boolean };
type Log = { id:number; date:string; type:string; note:string; pain:number };

const initialActivities: Activity[] = [
  { id:1, title:"Seduta di fisioterapia", kind:"Fisioterapia", date:"2026-12-16", done:false },
  { id:2, title:"Esercizi assegnati dal professionista", kind:"Esercizi", date:"2026-12-16", done:false },
  { id:3, title:"Visita di controllo", kind:"Visita", date:"2027-01-15", done:false },
];

const services = [
  { name:"Fisioterapia", desc:"Centri e professionisti per percorsi riabilitativi.", icon:"✳" },
  { name:"Diagnostica", desc:"Risonanze, radiografie, ecografie ed esami.", icon:"⌕" },
  { name:"Visite specialistiche", desc:"Trova il canale ufficiale per la prestazione.", icon:"＋" },
  { name:"Laboratori", desc:"Esami del sangue e analisi di laboratorio.", icon:"⌁" },
];

export default function SaluteMiaApp() {
  const [tab,setTab]=useState<Tab>("home");
  const [activities,setActivities]=useState<Activity[]>(initialActivities);
  const [logs,setLogs]=useState<Log[]>([]);
  const [title,setTitle]=useState("");
  const [kind,setKind]=useState("Fisioterapia");
  const [date,setDate]=useState("2026-12-17");
  const [showAdd,setShowAdd]=useState(false);
  const [query,setQuery]=useState("Fisioterapia");
  const [city,setCity]=useState("Torino");
  const [filter,setFilter]=useState("Tutte");
  const [sessionType,setSessionType]=useState("Fisioterapia");
  const [pain,setPain]=useState(3);
  const [note,setNote]=useState("");
  const [fileName,setFileName]=useState("");
  const completed=activities.filter(a=>a.done).length;
  const progress=activities.length?Math.round(completed/activities.length*100):0;
  const today=useMemo(()=>new Date().toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"}),[]);
  const mapUrl = "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(query+" "+city);
  const cupUrl = "https://www.salute.gov.it/portale/temi/p2_6.jsp?area=programmazioneSanitariaLea";
  function addActivity(){
    if(!title.trim())return;
    setActivities(v=>[...v,{id:Date.now(),title:title.trim(),kind,date,done:false}]);
    setTitle("");setShowAdd(false);
  }
  function addLog(){
    setLogs(v=>[{id:Date.now(),date:new Date().toLocaleDateString("it-IT"),type:sessionType,note:note.trim(),pain},...v]);
    setNote("");
  }
  return <main className="sm-app">
    <header className="sm-topbar">
      <button className="sm-brand" onClick={()=>setTab("home")} aria-label="SaluteMia, pagina iniziale"><span className="sm-logo">♥</span><span>SaluteMia<small>IL TUO PERCORSO DI CURA</small></span></button>
      <div className="sm-top-actions"><span className="sm-secure"><i/> Area personale dimostrativa</span><button className="sm-avatar" aria-label="Profilo">M</button></div>
    </header>
    <div className="sm-layout">
      <aside className="sm-sidebar">
        <div className="sm-side-label">IL TUO SPAZIO</div>
        <button className={tab==="home"?"active":""} onClick={()=>setTab("home")}><span>⌂</span>Panoramica</button>
        <button className={tab==="finder"?"active":""} onClick={()=>setTab("finder")}><span>⌕</span>Sanità Finder</button>
        <button className={tab==="recovery"?"active":""} onClick={()=>setTab("recovery")}><span>↗</span>Recovery Intelligence</button>
        <div className="sm-sidebar-note"><b>Un percorso, un solo posto.</b><p>Organizza le indicazioni ricevute e tieni traccia delle attività.</p></div>
        <div className="sm-side-bottom"><span>●</span> Dati di prova · non sincronizzati</div>
      </aside>
      <section className="sm-main">
        {tab==="home"&&<><div className="sm-welcome"><div><div className="sm-eyebrow">LA TUA SALUTE, PIÙ SEMPLICE</div><h1>Buongiorno, <em>Mario</em></h1><p>Organizza le attività del tuo percorso di cura, un passo alla volta.</p></div><div className="sm-date-card"><span>OGGI</span><b>{today}</b><small>Il tuo spazio personale</small></div></div>
          <div className="sm-banner"><div className="sm-banner-icon">✓</div><div><b>Il tuo percorso di recupero</b><p>Un esempio di piano organizzato dopo una visita.</p></div><span className="sm-demo-tag">DATI DIMOSTRATIVI</span></div>
          <div className="sm-stats"><div><span>ATTIVITÀ COMPLETATE</span><b>{completed} <small>/ {activities.length}</small></b><i>Continua il tuo percorso</i></div><div><span>PROGRESSO DEL PIANO</span><b>{progress}%</b><div className="sm-progress"><i style={{width:progress+"%"}}/></div></div><div><span>PROSSIMO APPUNTAMENTO</span><b>{activities.find(a=>!a.done)?.date?new Date(activities.find(a=>!a.done)!.date+"T12:00:00").toLocaleDateString("it-IT",{day:"numeric",month:"short"}):"Da programmare"}</b><i>Controlla le attività</i></div></div>
          <div className="sm-section-head"><div><div className="sm-eyebrow">IL TUO PIANO</div><h2>Le prossime attività</h2></div><button className="sm-outline" onClick={()=>setShowAdd(v=>!v)}>{showAdd?"Chiudi":"＋ Aggiungi attività"}</button></div>
          {showAdd&&<div className="sm-add-card"><label>Attività<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Es. controllo dal fisioterapista"/></label><label>Categoria<select value={kind} onChange={e=>setKind(e.target.value)}><option>Fisioterapia</option><option>Farmaco secondo prescrizione</option><option>Esame</option><option>Visita</option><option>Esercizi</option><option>Altro</option></select></label><label>Data<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><button className="sm-primary" onClick={addActivity}>Salva attività</button></div>}
          <div className="sm-activity-list">{activities.map(a=><div className={"sm-activity "+(a.done?"done":"")} key={a.id}><button className="sm-check" onClick={()=>setActivities(v=>v.map(x=>x.id===a.id?{...x,done:!x.done}:x))} aria-label={a.done?"Segna come da fare":"Segna come completata"}>{a.done?"✓":""}</button><div className="sm-activity-icon">{a.kind==="Fisioterapia"||a.kind==="Esercizi"?"↗":a.kind==="Visita"?"＋":"◷"}</div><div className="sm-activity-copy"><b>{a.title}</b><span>{a.kind} · {new Date(a.date+"T12:00:00").toLocaleDateString("it-IT",{day:"numeric",month:"long",year:"numeric"})}</span></div><span className={a.done?"sm-status done":"sm-status"}>{a.done?"Completata":"Da fare"}</span><button className="sm-delete" onClick={()=>setActivities(v=>v.filter(x=>x.id!==a.id))} aria-label="Elimina attività">×</button></div>)}</div>
          <div className="sm-section-head sm-upload-head"><div><div className="sm-eyebrow">DOCUMENTI</div><h2>Le indicazioni del professionista</h2></div></div><label className="sm-upload"><input type="file" accept=".pdf,image/*" onChange={e=>setFileName(e.target.files?.[0]?.name||"")}/><span className="sm-upload-icon">↑</span><span><b>{fileName||"Seleziona una prescrizione o un piano di cura"}</b><small>PDF o immagine · In questa anteprima il file non viene caricato né interpretato.</small></span><strong>Scegli file</strong></label>
        </>}
        {tab==="finder"&&<><div className="sm-page-heading"><div className="sm-eyebrow">SANITÀ FINDER</div><h1>Trova la prestazione <em>che ti serve.</em></h1><p>Individua strutture e canali ufficiali. Le disponibilità vanno sempre verificate con il fornitore.</p></div><div className="sm-search-card"><label>Quale prestazione cerchi?<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Es. fisioterapia, risonanza magnetica"/></label><label>In quale città?<input value={city} onChange={e=>setCity(e.target.value)} placeholder="Inserisci una città"/></label><div className="sm-filter-row">{["Tutte","SSN","Convenzionate","Private"].map(x=><button key={x} className={filter===x?"selected":""} onClick={()=>setFilter(x)}>{x}</button>)}</div><div className="sm-finder-actions"><a className="sm-primary" href={mapUrl} target="_blank" rel="noreferrer">Cerca strutture sulla mappa ↗</a><a className="sm-outline" href={cupUrl} target="_blank" rel="noreferrer">Informazioni SSN e LEA ↗</a></div><small>La ricerca sulla mappa apre un servizio esterno. Non mostriamo prezzi, convenzioni o appuntamenti non verificati.</small></div><div className="sm-section-head"><div><div className="sm-eyebrow">COSA PUOI CERCARE</div><h2>Prestazioni e servizi</h2></div></div><div className="sm-service-grid">{services.map(s=><button key={s.name} onClick={()=>setQuery(s.name)}><span>{s.icon}</span><b>{s.name}</b><small>{s.desc}</small><i>Usa questa ricerca →</i></button>)}</div><div className="sm-info-box"><b>Come funziona la ricerca</b><p>SaluteMia ti aiuta a individuare i canali per trovare una struttura. Per le prestazioni SSN, verifica prescrizione, priorità e disponibilità tramite il CUP della tua Regione. La convenzione deve essere confermata direttamente dalla struttura.</p></div></>}
        {tab==="recovery"&&<><div className="sm-page-heading"><div className="sm-eyebrow">RECOVERY INTELLIGENCE</div><h1>Il tuo recupero, <em>passo dopo passo.</em></h1><p>Registra le attività svolte e prepara un riepilogo da condividere con il professionista.</p></div><div className="sm-recovery-hero"><div><span>ATTIVITÀ COMPLETATE</span><b>{progress}%</b><p>{completed} di {activities.length} attività segnate come completate</p><div className="sm-progress"><i style={{width:progress+"%"}}/></div></div><div className="sm-recovery-symbol">↗</div></div><div className="sm-section-head"><div><div className="sm-eyebrow">DIARIO DEL PERCORSO</div><h2>Registra un aggiornamento</h2></div></div><div className="sm-log-card"><label>Tipo di aggiornamento<select value={sessionType} onChange={e=>setSessionType(e.target.value)}><option>Fisioterapia</option><option>Esercizi a casa</option><option>Controllo medico</option><option>Altro</option></select></label><label>Come descriveresti il dolore percepito? <b>{pain}/10</b><input type="range" min="0" max="10" value={pain} onChange={e=>setPain(Number(e.target.value))}/><small>Dato soggettivo da discutere con il professionista, non è una valutazione clinica.</small></label><label>Nota facoltativa<textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Come è andata l'attività? Hai incontrato difficoltà?"/></label><button className="sm-primary" onClick={addLog}>＋ Registra aggiornamento</button></div><div className="sm-section-head"><div><div className="sm-eyebrow">STORICO</div><h2>I tuoi aggiornamenti</h2></div></div><div className="sm-log-list">{logs.length===0?<div className="sm-empty"><span>◷</span><b>Nessun aggiornamento ancora</b><small>Quando registri un'attività, la ritroverai qui.</small></div>:logs.map(l=><div className="sm-log-row" key={l.id}><div className="sm-log-dot"/><div><b>{l.type}</b><span>{l.date} · Dolore riferito: {l.pain}/10</span>{l.note&&<p>{l.note}</p>}</div></div>)}</div><div className="sm-info-box"><b>Condivisione con il professionista</b><p>Questa anteprima non invia dati a medici o strutture. La condivisione protetta e autorizzata sarà attivata dopo l'integrazione di account, permessi e infrastruttura sanitaria.</p></div></>}
        <footer className="sm-footer">SaluteMia · Anteprima funzionale · Nessun dato sanitario viene inviato o sincronizzato.</footer>
      </section>
    </div>
    <nav className="sm-mobile-nav"><button className={tab==="home"?"active":""} onClick={()=>setTab("home")}>⌂<small>Home</small></button><button className={tab==="finder"?"active":""} onClick={()=>setTab("finder")}>⌕<small>Trova</small></button><button className={tab==="recovery"?"active":""} onClick={()=>setTab("recovery")}>↗<small>Recupero</small></button></nav>
  </main>;
}
