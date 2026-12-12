"use client";

import { useMemo, useState } from "react";

type Status = "Nuova" | "In lavorazione" | "In attesa" | "Completata";
type Kind = "Amministrativa" | "Clinica" | "Documenti" | "Appuntamento";
type RequestItem = { id:string; name:string; initials:string; subject:string; detail:string; kind:Kind; source:string; received:string; status:Status; owner:string; due:string; priority:"Alta"|"Normale"; needsDoctor:boolean; missing:string[]; draft:string };

const seed:RequestItem[] = [
 {id:"SF-2481",name:"Elena Bianchi",initials:"EB",subject:"Richiesta rinnovo prescrizione",detail:"La paziente chiede come procedere per il rinnovo della prescrizione già in uso.",kind:"Amministrativa",source:"Telefono",received:"09:42",status:"Nuova",owner:"Da assegnare",due:"Oggi, 12:00",priority:"Alta",needsDoctor:true,missing:["Conferma del medico"],draft:"Buongiorno Elena, abbiamo ricevuto la sua richiesta. L'abbiamo inoltrata al medico per la verifica. La ricontatteremo appena avremo un riscontro."},
 {id:"SF-2480",name:"Marco Ferri",initials:"MF",subject:"Spostamento appuntamento",detail:"Chiede di spostare il controllo fissato per venerdì pomeriggio.",kind:"Appuntamento",source:"WhatsApp",received:"09:28",status:"In lavorazione",owner:"Sara · Segreteria",due:"Oggi, 11:30",priority:"Normale",needsDoctor:false,missing:[],draft:"Buongiorno Marco, possiamo verificare una nuova disponibilità. Ci indica se preferisce mattina o pomeriggio?"},
 {id:"SF-2479",name:"Paola Conti",initials:"PC",subject:"Documenti prima visita",detail:"Ha inviato la richiesta di prima visita ma manca la documentazione precedente.",kind:"Documenti",source:"Email",received:"09:10",status:"In attesa",owner:"Sara · Segreteria",due:"Domani",priority:"Normale",needsDoctor:false,missing:["Referti precedenti","Impegnativa"],draft:"Buongiorno Paola, per completare la preparazione della visita le chiediamo di inviarci i referti precedenti e l'impegnativa, se disponibile."},
 {id:"SF-2478",name:"Luca Moretti",initials:"LM",subject:"Chiarimento su indicazioni cliniche",detail:"Il paziente chiede se deve modificare una terapia prima dell'esame.",kind:"Clinica",source:"WhatsApp",received:"08:56",status:"Nuova",owner:"Da assegnare",due:"Priorità medico",priority:"Alta",needsDoctor:true,missing:["Valutazione del medico"],draft:"Buongiorno Luca, abbiamo ricevuto il suo messaggio. Per sicurezza non modifichi la terapia sulla base di questo messaggio: il medico deve verificare la sua richiesta. Le faremo sapere."},
 {id:"SF-2477",name:"Giovanna Riva",initials:"GR",subject:"Copia fattura",detail:"Richiede una copia della fattura della visita del mese scorso.",kind:"Amministrativa",source:"Email",received:"08:31",status:"Completata",owner:"Marco · Segreteria",due:"Completata",priority:"Normale",needsDoctor:false,missing:[],draft:"Buongiorno, in allegato trova la copia della fattura richiesta."},
 {id:"SF-2476",name:"Andrea Gallo",initials:"AG",subject:"Preparazione esame diagnostico",detail:"Chiede conferma dell'orario di digiuno indicato nel foglio consegnato.",kind:"Clinica",source:"Telefono",received:"Ieri, 17:48",status:"In lavorazione",owner:"Dott. Rinaldi",due:"Oggi, 10:30",priority:"Alta",needsDoctor:true,missing:["Conferma istruzioni"],draft:"Buongiorno Andrea, abbiamo inoltrato la richiesta al medico. Non anticipi né modifichi le indicazioni ricevute: attendiamo una conferma dello studio."}
];

const nav = [{id:"overview",icon:"▦",label:"Panoramica"},{id:"inbox",icon:"▤",label:"Messaggi e richieste"},{id:"documents",icon:"▧",label:"Visite da preparare"},{id:"follow",icon:"◷",label:"In attesa"},{id:"channels",icon:"↔",label:"Canali e automazioni"},{id:"templates",icon:"✉",label:"Modelli di risposta"}];
const statusClass = (s:Status) => s==="Nuova"?"new":s==="In lavorazione"?"progress":s==="In attesa"?"waiting":"done";

export default function StudioFlowApp(){
 const [items,setItems]=useState(seed);
 const [active,setActive]=useState("SF-2481");
 const [section,setSection]=useState("overview");
 const [filter,setFilter]=useState("Tutte");
 const [query,setQuery]=useState("");
 const [showNew,setShowNew]=useState(false);
 const [newName,setNewName]=useState("");
 const [newSubject,setNewSubject]=useState("");
 const [newDetail,setNewDetail]=useState("");
 const [newSource,setNewSource]=useState("Telefono");
 const [newKind,setNewKind]=useState<Kind>("Amministrativa");
 const [toast,setToast]=useState("");
 const [showDraft,setShowDraft]=useState(false);
 const [mobileMenu,setMobileMenu]=useState(false);
 const current=items.find(x=>x.id===active) || items[0];
 const open=items.filter(x=>x.status!=="Completata");
 const counts={open:open.length,new:items.filter(x=>x.status==="Nuova").length,doctor:items.filter(x=>x.needsDoctor && x.status!=="Completata").length,waiting:items.filter(x=>x.status==="In attesa").length};
 const filtered=useMemo(()=>items.filter(x=>{
  const matchesQuery=(x.name+" "+x.subject+" "+x.id).toLowerCase().includes(query.toLowerCase());
  const matchesFilter=filter==="Tutte" || x.status===filter || (filter==="Da verificare dal medico" && x.needsDoctor);
  const matchesSection=(section!=="follow" || x.status==="In attesa") && (section!=="documents" || x.missing.length>0);
  return matchesQuery&&matchesFilter&&matchesSection;
 }),[items,query,filter,section]);
 const update=(id:string,patch:Partial<RequestItem>)=>setItems(prev=>prev.map(x=>x.id===id?{...x,...patch}:x));
 const notify=(message:string)=>{setToast(message);window.setTimeout(()=>setToast(""),2600)};
 const createRequest=()=>{
  if(!newName.trim()||!newSubject.trim()){notify("Inserisci almeno nome e oggetto della richiesta.");return;}
  const id="SF-"+(2482+items.length-seed.length);
  const item:RequestItem={id,name:newName.trim(),initials:newName.trim().split(/\s+/).map(x=>x[0]).slice(0,2).join("").toUpperCase(),subject:newSubject.trim(),detail:newDetail.trim()||"Nessuna descrizione aggiunta.",kind:newKind,source:newSource,received:"Adesso",status:"Nuova",owner:"Da assegnare",due:"Da definire",priority:"Normale",needsDoctor:newKind==="Clinica",missing:[],draft:"Buongiorno, abbiamo ricevuto la sua richiesta. La presa in carico è stata registrata e le daremo un riscontro appena possibile."};
  setItems(prev=>[item,...prev]);setActive(id);setSection("inbox");setFilter("Tutte");setShowNew(false);setNewName("");setNewSubject("");setNewDetail("");notify("Richiesta aggiunta alla coda.");
 };
 const complete=()=>{update(current.id,{status:"Completata"});notify("Richiesta contrassegnata come completata.");};
 const copyDraft=async()=>{try{await navigator.clipboard.writeText(current.draft);notify("Bozza copiata. Verificala prima dell'invio.");}catch{notify("Copia non disponibile in questo browser.");}};
 const title=section==="overview"?"Panoramica":section==="inbox"?"Tutte le richieste":section==="documents"?"Visite da preparare":section==="follow"?"Da ricontattare":"Risposte rapide";
 return <main className="sf-app">
  <aside className={`sf-sidebar ${mobileMenu?"sf-sidebar-open":""}`}>
   <a className="sf-brand" href="/"><span className="sf-brand-symbol">S</span><span>studio<span>flow</span></span></a>
   <div className="sf-workspace-switch"><div className="sf-clinic-avatar">SM</div><div><b>Studio Medico Rinaldi</b><small>Workspace demo</small></div><span>⌄</span></div>
   <div className="sf-nav-label">LAVORO</div>
   {nav.map(n=><button key={n.id} className={`sf-nav-item ${section===n.id?"active":""}`} onClick={()=>{setSection(n.id);setMobileMenu(false);if(n.id==="inbox"||n.id==="documents")setFilter("Tutte");}}><span>{n.icon}</span>{n.label}{n.id==="inbox"&&<i>{counts.open}</i>}</button>)}
   <div className="sf-nav-label sf-nav-label-lower">GESTIONE</div>
   <button className="sf-nav-item" onClick={()=>notify("La gestione dei membri sarà attivata nella versione con account.")}><span>♙</span>Team e permessi</button>
   <button className="sf-nav-item" onClick={()=>notify("Le impostazioni saranno disponibili nella versione completa.")}><span>⚙</span>Impostazioni</button>
   <div className="sf-sidebar-bottom"><div className="sf-help-badge">?</div><b>Un flusso più ordinato.</b><p>Le richieste hanno un responsabile, uno stato e un prossimo passo.</p><span>Anteprima prodotto · Dati dimostrativi</span></div>
   <div className="sf-profile"><div className="sf-profile-avatar">DR</div><div><b>Dott. Rinaldi</b><small>Amministratore</small></div><button onClick={()=>notify("Profilo demo")}>•••</button></div>
  </aside>
  <section className="sf-main">
   <header className="sf-topbar"><button className="sf-mobile-menu" onClick={()=>setMobileMenu(v=>!v)}>☰</button><div className="sf-breadcrumb">Studio Medico Rinaldi <span>/</span> <b>{title}</b></div><div className="sf-top-actions"><span className="sf-demo-chip"><i/> Ambiente demo</span><button className="sf-icon-btn" onClick={()=>notify("Nessuna nuova notifica.")}>♧<i/></button><div className="sf-top-avatar">DR</div></div></header>
   <div className="sf-content">
    <div className="sf-heading-row"><div><div className="sf-eyebrow">OPERATIVITÀ DELLO STUDIO <span>·</span> OGGI</div><h1>{section==="overview"?"Ogni visita pronta. Nessun passaggio dimenticato.":title}</h1><p>{section==="overview"?"StudioFlow controlla documenti, conferme e attività prima dell appuntamento.":"Controlla ciò che manca, chi deve occuparsene e cosa rischia di restare indietro."}</p></div><button className="sf-primary" onClick={()=>setShowNew(true)}><span>＋</span> Nuova richiesta</button></div>
    {section==="overview" ? <>
     <div className="sf-kpi-grid">
      <button className="sf-kpi" onClick={()=>{setSection("inbox");setFilter("Tutte");}}><span>RICHIESTE APERTE</span><strong>{counts.open}</strong><small><i className="sf-kpi-dot blue"/> Da prendere in carico o completare</small><b>→</b></button>
      <button className="sf-kpi" onClick={()=>{setSection("inbox");setFilter("Nuova");}}><span>NUOVE</span><strong>{counts.new}</strong><small><i className="sf-kpi-dot orange"/> Da leggere e assegnare</small><b>→</b></button>
      <button className="sf-kpi" onClick={()=>{setSection("inbox");setFilter("Da verificare dal medico");}}><span>REVISIONE MEDICA</span><strong>{counts.doctor}</strong><small><i className="sf-kpi-dot red"/> Richiedono valutazione clinica</small><b>→</b></button>
      <button className="sf-kpi" onClick={()=>{setSection("follow");setFilter("Tutte");}}><span>IN ATTESA</span><strong>{counts.waiting}</strong><small><i className="sf-kpi-dot violet"/> Serve un riscontro o un documento</small><b>→</b></button>
     </div>
     <div className="sf-overview-grid">
      <section className="sf-panel sf-queue-panel"><div className="sf-panel-head"><div><h2>Da gestire adesso</h2><p>Le richieste che richiedono un prossimo passo.</p></div><button onClick={()=>{setSection("inbox");setFilter("Tutte");}}>Apri tutte <span>→</span></button></div>
       <div className="sf-queue-list">{items.filter(x=>x.status!=="Completata").slice(0,5).map(x=><button className={`sf-queue-row ${active===x.id?"selected":""}`} key={x.id} onClick={()=>{setActive(x.id);setShowDraft(false);}}><div className="sf-person-avatar">{x.initials}</div><div className="sf-queue-copy"><div><b>{x.name}</b><span>{x.received}</span></div><strong>{x.subject}</strong><small>{x.source} <i>·</i> {x.kind}</small></div><span className={`sf-status sf-status-${statusClass(x.status)}`}>{x.status}</span><span className="sf-row-arrow">›</span></button>)}</div>
       <div className="sf-panel-foot"><span>Mostrando {Math.min(5,open.length)} di {open.length} richieste aperte</span><button onClick={()=>{setSection("inbox");setFilter("Tutte");}}>Vai alla coda completa</button></div>
      </section>
      <section className="sf-panel sf-priority-panel"><div className="sf-panel-head"><div><h2>Attenzione del medico</h2><p>Richieste che non devono ricevere risposte automatiche.</p></div><span className="sf-priority-count">{counts.doctor}</span></div>
       {items.filter(x=>x.needsDoctor&&x.status!=="Completata").map(x=><button key={x.id} className="sf-priority-row" onClick={()=>setActive(x.id)}><span className="sf-priority-icon">!</span><span><b>{x.subject}</b><small>{x.name} · {x.received}</small></span><i>›</i></button>)}
       <div className="sf-rule-note"><span>ⓘ</span><p>Le richieste cliniche vengono segnalate al medico. StudioFlow non formula diagnosi né modifica terapie.</p></div>
      </section>
     </div>
     <section className="sf-panel sf-documents-panel"><div className="sf-panel-head"><div><h2>Visite non ancora pronte</h2><p>Documenti, conferme e verifiche da completare prima dell appuntamento.</p></div><button onClick={()=>setSection("documents")}>Apri elenco <span>→</span></button></div><div className="sf-document-list">{items.filter(x=>x.missing.length>0).map(x=><div className="sf-document-row" key={x.id}><div className="sf-person-avatar">{x.initials}</div><div><b>{x.name}</b><small>{x.subject}</small></div><span>{x.missing.length} elementi</span><button onClick={()=>{setActive(x.id);setSection("inbox");}}>Apri →</button></div>)}</div></section>
     <section className="sf-panel sf-flow-panel"><div className="sf-panel-head"><div><h2>Il controllo prima della visita</h2><p>StudioFlow segue i passaggi fino a quando la visita è pronta.</p></div><span className="sf-today-label">OGGI</span></div><div className="sf-flow-steps"><div><span className="sf-flow-number">01</span><b>Richiesta</b><small>WhatsApp · Email · Telefono</small></div><i>→</i><div><span className="sf-flow-number">02</span><b>Preparazione</b><small>Documenti · Conferme · Scadenze</small></div><i>→</i><div><span className="sf-flow-number">03</span><b>Controllo</b><small>Elementi mancanti e responsabile</small></div><i>→</i><div><span className="sf-flow-number">04</span><b>Visita pronta</b><small>Passaggi completati e tracciati</small></div></div></section>
    </> : section==="channels" ? <>
     <section className="sf-panel sf-channels-intro"><div className="sf-panel-head"><div><h2>I canali sono ingressi, non il prodotto</h2><p>WhatsApp ed email portano le richieste in StudioFlow. Il valore è il controllo dei passaggi successivi: documenti, conferme, responsabilità e visite pronte.</p></div><span className="sf-demo-chip">ANTEPRIMA</span></div></section>
     <div className="sf-channel-grid">
      <article className="sf-channel-card"><div className="sf-channel-top"><span className="sf-channel-icon whatsapp">◉</span><span className="sf-channel-state">Da collegare</span></div><h3>WhatsApp Business</h3><p>Ricevi i messaggi del numero ufficiale dello studio e trasformali in richieste assegnabili. Non colleghiamo account WhatsApp personali.</p><button onClick={()=>notify("Collegamento non ancora attivo: serviranno un account Meta Business e la configurazione ufficiale WhatsApp Cloud API.")}>Configura WhatsApp →</button></article>
      <article className="sf-channel-card"><div className="sf-channel-top"><span className="sf-channel-icon email">✉</span><span className="sf-channel-state">Da collegare</span></div><h3>Email dello studio</h3><p>Raccogli le email in ingresso, assegna la richiesta e prepara una risposta da controllare prima dell'invio.</p><button onClick={()=>notify("Collegamento email non ancora attivo in questa demo.")}>Configura email →</button></article>
      <article className="sf-channel-card"><div className="sf-channel-top"><span className="sf-channel-icon webform">▤</span><span className="sf-channel-state">Anteprima</span></div><h3>Modulo sul sito</h3><p>Un modulo semplice per richieste amministrative, appuntamenti e invio di documenti senza usare chat personali.</p><button onClick={()=>notify("Il modulo web sarà configurabile nella versione con backend.")}>Vedi configurazione →</button></article>
     </div>
     <section className="sf-panel sf-automation-panel"><div className="sf-panel-head"><div><h2>Risposte automatiche, con regole chiare</h2><p>StudioFlow può gestire solo comunicazioni amministrative pre-approvate.</p></div><span className="sf-automation-label">CONTROLLO UMANO</span></div>
      <div className="sf-automation-row"><div><b>Conferma di ricezione</b><p>“Abbiamo ricevuto il messaggio. La segreteria lo prenderà in carico.”</p></div><span className="sf-auto-tag">Automatizzabile</span></div>
      <div className="sf-automation-row"><div><b>Richiesta di documenti mancanti</b><p>Invia un elenco già verificato dalla segreteria, senza interpretare referti o dati clinici.</p></div><span className="sf-auto-tag">Con approvazione</span></div>
      <div className="sf-automation-row"><div><b>Domande su sintomi, terapie o esami</b><p>Nessuna risposta clinica generata: la richiesta viene fermata e inoltrata al medico.</p></div><span className="sf-auto-tag blocked">Mai automatica</span></div>
      <div className="sf-automation-foot"><span>ⓘ</span> Le risposte automatiche reali saranno attivate solo dopo il collegamento dei canali, la verifica dei testi, le autorizzazioni e le regole di privacy dello studio.</div>
     </section>
    </> : section==="templates" ? <div className="sf-template-grid">{[{t:"Richiesta ricevuta",d:"Conferma di presa in carico",v:"Buongiorno, abbiamo ricevuto la sua richiesta. Il nostro staff la prenderà in carico e le daremo un riscontro appena possibile."},{t:"Documenti mancanti",d:"Richiesta integrazione documentale",v:"Per completare la preparazione della visita, le chiediamo di inviarci i documenti indicati. Per qualsiasi dubbio può contattare la segreteria."},{t:"In revisione medica",d:"Richiesta che richiede il parere del medico",v:"Abbiamo inoltrato la sua richiesta al medico. Non modifichi le indicazioni ricevute fino a quando non avrà ricevuto una conferma dallo studio."},{t:"Appuntamento",d:"Conferma preferenza oraria",v:"Per verificare una nuova disponibilità, ci indica se preferisce un appuntamento al mattino o al pomeriggio?"}].map((x,i)=><div className="sf-template-card" key={x.t}><div className="sf-template-icon">{["✉","▧","✚","◷"][i]}</div><span>MODELLO {String(i+1).padStart(2,"0")}</span><h3>{x.t}</h3><p>{x.d}</p><blockquote>{x.v}</blockquote><button onClick={async()=>{try{await navigator.clipboard.writeText(x.v);notify("Modello copiato negli appunti.");}catch{notify("Copia non disponibile.");}}}>Copia modello →</button></div>)}</div> : <>
     <section className="sf-panel sf-inbox-panel"><div className="sf-inbox-toolbar"><div className="sf-search"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cerca paziente, richiesta o codice..."/></div><div className="sf-filter-pills">{["Tutte","Nuova","In lavorazione","In attesa","Da verificare dal medico"].map(x=><button key={x} className={filter===x?"active":""} onClick={()=>setFilter(x)}>{x}</button>)}</div></div>
      <div className="sf-inbox-layout"><div className="sf-inbox-list">{filtered.map(x=><button key={x.id} className={`sf-inbox-item ${active===x.id?"active":""}`} onClick={()=>{setActive(x.id);setShowDraft(false);}}><div className="sf-person-avatar">{x.initials}</div><div className="sf-inbox-item-copy"><div><b>{x.name}</b><small>{x.received}</small></div><strong>{x.subject}</strong><span>{x.source} · {x.kind}</span><div className="sf-inbox-item-bottom"><span className={`sf-status sf-status-${statusClass(x.status)}`}>{x.status}</span>{x.needsDoctor&&<em>Revisione medica</em>}</div></div></button>)}{filtered.length===0&&<div className="sf-empty">Nessuna richiesta corrisponde ai filtri.</div>}</div>
       <div className="sf-detail"><div className="sf-detail-head"><div><span className="sf-detail-id">{current.id}</span><span className={`sf-status sf-status-${statusClass(current.status)}`}>{current.status}</span></div><button onClick={()=>notify("Altre azioni disponibili nella versione completa.")}>•••</button></div><div className="sf-detail-person"><div className="sf-person-avatar large">{current.initials}</div><div><h2>{current.name}</h2><p>Richiesta ricevuta tramite {current.source.toLowerCase()} alle {current.received}</p></div></div><div className="sf-detail-subject"><span>OGGETTO</span><h3>{current.subject}</h3><p>{current.detail}</p></div>
        {current.needsDoctor&&<div className="sf-clinical-flag"><span>✚</span><div><b>Richiede revisione del medico</b><p>Non inviare risposte cliniche automatiche. La segreteria può confermare la ricezione e inoltrare la richiesta.</p></div></div>}
        <div className="sf-detail-fields"><label>Responsabile<select value={current.owner} onChange={e=>update(current.id,{owner:e.target.value})}><option>Da assegnare</option><option>Sara · Segreteria</option><option>Marco · Segreteria</option><option>Dott. Rinaldi</option></select></label><label>Stato<select value={current.status} onChange={e=>update(current.id,{status:e.target.value as Status})}><option>Nuova</option><option>In lavorazione</option><option>In attesa</option><option>Completata</option></select></label><label>Prossima scadenza<input value={current.due} onChange={e=>update(current.id,{due:e.target.value})}/></label></div>
        {current.missing.length>0&&<div className="sf-missing"><b>Elementi da verificare</b>{current.missing.map(m=><span key={m}>○ {m}</span>)}</div>}
        <div className="sf-draft-section"><div className="sf-draft-title"><b>Bozza di risposta</b><span>DA VERIFICARE PRIMA DELL'INVIO</span></div>{showDraft?<textarea value={current.draft} onChange={e=>update(current.id,{draft:e.target.value})}/>:<p>{current.draft}</p>}<div className="sf-draft-actions"><button onClick={()=>setShowDraft(v=>!v)}>{showDraft?"Chiudi modifica":"Modifica bozza"}</button><button onClick={copyDraft}>Copia testo</button></div></div>
        <div className="sf-detail-actions"><button className="sf-secondary" onClick={()=>update(current.id,{status:"In attesa"})}>Metti in attesa</button><button className="sf-primary" onClick={complete}>Segna completata <span>✓</span></button></div>
        <div className="sf-audit-note">Le modifiche in questa anteprima sono locali e non vengono inviate al paziente.</div>
       </div>
      </div>
     </section>
    </>}
    <footer className="sf-footer"><span>STUDIOFLOW <i>·</i> AMBIENTE DIMOSTRATIVO</span><span>Si affianca al gestionale esistente. Nessuna decisione clinica automatica.</span></footer>
   </div>
  </section>
  {showNew&&<div className="sf-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowNew(false);}}><form className="sf-modal" onSubmit={e=>{e.preventDefault();createRequest();}}><div className="sf-modal-head"><div><span>NUOVA ATTIVITÀ</span><h2>Registra una richiesta</h2><p>Inserisci il minimo necessario per assegnare il prossimo passo.</p></div><button type="button" onClick={()=>setShowNew(false)}>×</button></div><label>Nome paziente<input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Es. Maria Rossi" required/></label><label>Oggetto della richiesta<input value={newSubject} onChange={e=>setNewSubject(e.target.value)} placeholder="Es. Spostamento appuntamento" required/></label><label>Descrizione<textarea value={newDetail} onChange={e=>setNewDetail(e.target.value)} placeholder="Aggiungi solo le informazioni necessarie..." rows={3}/></label><div className="sf-modal-row"><label>Canale<select value={newSource} onChange={e=>setNewSource(e.target.value)}><option>Telefono</option><option>WhatsApp</option><option>Email</option><option>Sportello</option><option>Modulo web</option></select></label><label>Categoria<select value={newKind} onChange={e=>setNewKind(e.target.value as Kind)}><option>Amministrativa</option><option>Appuntamento</option><option>Documenti</option><option>Clinica</option></select></label></div><div className="sf-modal-warning">Non inserire diagnosi, dettagli clinici o dati sanitari non necessari in questa demo.</div><div className="sf-modal-actions"><button type="button" className="sf-secondary" onClick={()=>setShowNew(false)}>Annulla</button><button className="sf-primary" type="submit">Aggiungi alla coda →</button></div></form></div>}
  {toast&&<div className="sf-toast">{toast}</div>}
 </main>;
}
