"use client";

import { useEffect, useState, type FormEvent } from "react";
import Rimborso24Assistant from "@/components/rimborso24-assistant";

function BrandMark(){return <svg viewBox="0 0 64 54" aria-hidden="true"><path d="M5 42C12 21 24 7 39 5c8-1 14 2 19 8-11-5-21 0-28 9-5 7-9 15-12 24Z" fill="#079b58"/><path d="M16 48C22 30 33 16 47 12c6-2 11-1 15 2-10-1-18 6-24 16-4 6-7 12-9 18Z" fill="#ed3342"/><path d="M2 47c5-2 9-5 13-9l-3 10H2Z" fill="#079b58"/></svg>}
type AgendaItem={id:string;title:string;date:string;done:boolean};
function AgendaPanel({kind}:{kind:"citizen"|"business"}){
 const key="portale-agenda-"+kind;
 const [items,setItems]=useState<AgendaItem[]>([]);
 const [title,setTitle]=useState("");
 const [date,setDate]=useState("");
 const [ready,setReady]=useState(false);
 useEffect(()=>{try{const raw=window.localStorage.getItem(key);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setItems(parsed.filter(x=>x&&typeof x.title==="string"&&typeof x.date==="string"));}}catch{}setReady(true);},[key]);
 useEffect(()=>{if(ready)window.localStorage.setItem(key,JSON.stringify(items));},[items,key,ready]);
 useEffect(()=>{const handler=(event:Event)=>{const value=(event as CustomEvent<string>).detail;if(typeof value==="string"&&value.trim()){setTitle(value.trim().slice(0,100));document.getElementById("pi-agenda-form")?.scrollIntoView({behavior:"smooth",block:"center"});}};window.addEventListener("portale-agenda-add",handler);return()=>window.removeEventListener("portale-agenda-add",handler);},[]);
 function add(e:FormEvent){e.preventDefault();if(!title.trim()||!date)return;setItems(old=>[...old,{id:crypto.randomUUID(),title:title.trim(),date,done:false}].sort((a,b)=>a.date.localeCompare(b.date)));setTitle("");setDate("");}
 function toggle(id:string){setItems(old=>old.map(x=>x.id===id?{...x,done:!x.done}:x));}
 function remove(id:string){setItems(old=>old.filter(x=>x.id!==id));}
 function exportCalendar(){if(!items.length)return;const stamp=(d:string)=>d.replace(/[-:]/g,"")+"T090000";const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Portale Italia//Agenda//IT","CALSCALE:GREGORIAN",...items.filter(x=>!x.done).flatMap(x=>["BEGIN:VEVENT","UID:"+x.id+"@prezzospesa.it","DTSTAMP:"+new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,""),"DTSTART:"+stamp(x.date),"DTEND:"+stamp(x.date).replace("T090000","T093000"),"SUMMARY:"+x.title.replace(/[\\,;]/g,"\\$&"),"END:VEVENT"]),"END:VCALENDAR"];const blob=new Blob([lines.join("\r\n")],{type:"text/calendar;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="agenda-portale-italia.ics";a.click();URL.revokeObjectURL(url);}
 return <section className="pi-agenda">
  <div className="pi-agenda-heading"><div><span className="pi-kicker">ORGANIZZAZIONE PERSONALE</span><h2>La tua agenda</h2><p>Trasforma i prossimi passaggi in attività con una data. Puoi esportarle nel calendario che utilizzi.</p></div><button type="button" className="pi-agenda-export" onClick={exportCalendar} disabled={!items.some(x=>!x.done)}>Esporta calendario ↗</button></div>
  <form className="pi-agenda-form" id="pi-agenda-form" onSubmit={add}><label>Attività<input value={title} onChange={e=>setTitle(e.target.value)} placeholder={kind==="citizen"?"Es. Chiamare l'ufficio per la pratica":"Es. Ricontattare il cliente per il preventivo"} maxLength={100}/></label><label>Data<input type="date" value={date} onChange={e=>setDate(e.target.value)} min={new Date().toISOString().slice(0,10)}/></label><button type="submit" disabled={!title.trim()||!date}>Aggiungi <span>＋</span></button></form>
  <div className="pi-agenda-list">{items.length===0?<div className="pi-agenda-empty"><span>▦</span><b>La tua agenda è pronta</b><small>Aggiungi una scadenza o un prossimo passo: resterà salvato su questo dispositivo.</small></div>:items.map(item=><article className={"pi-agenda-item"+(item.done?" is-done":"")} key={item.id}><button type="button" className="pi-agenda-check" aria-label={item.done?"Segna come da fare":"Segna come completata"} onClick={()=>toggle(item.id)}>{item.done?"✓":""}</button><div><b>{item.title}</b><small>{new Date(item.date+"T12:00:00").toLocaleDateString("it-IT",{day:"2-digit",month:"long",year:"numeric"})}</small></div><button type="button" className="pi-agenda-remove" onClick={()=>remove(item.id)} aria-label="Elimina attività">×</button></article>)}</div>
  <small className="pi-agenda-foot">Le attività sono salvate localmente nel browser. L'esportazione crea un file .ics importabile in Google Calendar, Outlook e altri calendari; non c'è ancora sincronizzazione automatica con account esterni.</small>
 </section>;
}
const citizenSections=[
 {n:"01",icon:"⌂",title:"Casa e bollette",desc:"Capire spese, utenze, affitto, lavori e preventivi domestici.",prompt:"Aiutami a capire e gestire un problema relativo a casa, affitto, bollette o lavori domestici."},
 {n:"02",icon:"✚",title:"Salute e cure",desc:"Orientarsi tra visite, liste d'attesa, dentisti, veterinari e documenti.",prompt:"Ho bisogno di orientamento per una visita, una lista d'attesa o una spesa sanitaria."},
 {n:"03",icon:"€",title:"Lavoro e reddito",desc:"Informazioni pratiche su diritti, pagamenti, contratti e tutele.",prompt:"Ho un problema legato al lavoro, a un pagamento o a un mio diritto: aiutami a capire i passaggi."},
 {n:"04",icon:"↗",title:"Mobilità e trasporti",desc:"Disservizi, ritardi, multe, veicoli, riparazioni e rimborsi.",prompt:"Ho un problema con trasporti, un veicolo, una riparazione o un disservizio."},
 {n:"05",icon:"⚖",title:"Acquisti e diritti",desc:"Reclami, garanzie, rimborsi, pratiche e rapporti con i fornitori.",prompt:"Ho un problema con un acquisto, un contratto, un rimborso o una pratica burocratica."}
];
const businessSections=[
 {n:"01",icon:"◎",title:"Clienti e richieste",desc:"Raccogliere le informazioni, preparare risposte e seguire le richieste.",prompt:"Sono un'azienda: aiutami a organizzare una richiesta di un cliente e preparare una risposta professionale."},
 {n:"02",icon:"▤",title:"Preventivi e pagamenti",desc:"Preparare preventivi, chiarire voci di costo e solleciti cortesi.",prompt:"Sono un'azienda: aiutami a preparare un preventivo chiaro e una comunicazione di follow-up."},
 {n:"03",icon:"▦",title:"Agenda e appuntamenti",desc:"Pianificare sopralluoghi, consegne, appuntamenti e scadenze.",prompt:"Sono un'azienda: aiutami a organizzare appuntamenti, sopralluoghi e scadenze operative."},
 {n:"04",icon:"↘",title:"Costi e fornitori",desc:"Confrontare offerte, leggere condizioni e individuare costi da verificare.",prompt:"Sono un'azienda: aiutami ad analizzare un'offerta di un fornitore e individuare costi e condizioni da verificare."},
 {n:"05",icon:"⚙",title:"Personale e organizzazione",desc:"Procedure interne, turni, attività ricorrenti e documenti operativi.",prompt:"Sono un'azienda: aiutami a organizzare un'attività interna o una procedura operativa."}
];
function ServiceWorkspace({kind}:{kind:"citizen"|"business"}){
 const isCitizen=kind==="citizen";const sections=isCitizen?citizenSections:businessSections;
 const [active,setActive]=useState("assistant");
 const start=(prompt:string)=>{setActive("assistant");window.dispatchEvent(new CustomEvent("portale-prompt",{detail:prompt}));document.getElementById("pi-work-assistant")?.scrollIntoView({behavior:"smooth",block:"start"});};
 return <main className="pi-workspace">
  <header className="pi-work-header"><a className="pd-brand" href="/"><span className="pd-logo"><BrandMark/></span><span><b>Portale Italia</b><small>{isCitizen?"AREA CITTADINI · GRATUITA":"AREA AZIENDE · PROFESSIONALE"}</small></span></a><nav><a href="/">Cambia profilo</a><a href="/privacy">Privacy</a></nav></header>
  <section className="pi-work-hero"><div><span className="pi-kicker">{isCitizen?"IL TUO SPAZIO PERSONALE":"IL TUO SPAZIO DI LAVORO"}</span><h1>{isCitizen?<>Le cose importanti,<br/><em>più semplici da gestire.</em></>:<>Più ordine nel lavoro.<br/><em>Più tempo per la tua attività.</em></>}</h1><p>{isCitizen?"Scegli da dove partire. Racconta il problema all’assistente e costruisci un percorso pratico, con fonti e passaggi verificabili.":"Uno spazio operativo per affrontare richieste, preventivi, appuntamenti e attività quotidiane. L’assistente ti aiuta a preparare il lavoro, senza inventare dati o azioni completate."}</p><div className="pi-work-meta"><span>✓ {isCitizen?"Accesso gratuito":"Area professionale"}</span><span>✓ Assistente guidato</span><span>✓ Agenda integrata</span></div></div><div className="pi-work-hero-card"><div className="pi-work-card-icon">{isCitizen?"✦":"▦"}</div><b>{isCitizen?"Da un problema a un piano d'azione":"Dalle richieste alle prossime attività"}</b><p>{isCitizen?"Analisi, documenti utili e prossimi passi in un unico posto.":"Organizza ciò che devi seguire e prepara comunicazioni professionali."}</p><button onClick={()=>document.getElementById("pi-work-sections")?.scrollIntoView({behavior:"smooth"})}>Esplora le sezioni ↓</button></div></section>
  <section className="pi-work-content" id="pi-work-sections"><div className="pi-work-section-heading"><span className="pi-kicker">{isCitizen?"LE CINQUE AREE DELLA VITA QUOTIDIANA":"LE CINQUE AREE DELLA TUA ATTIVITÀ"}</span><h2>{isCitizen?"Su cosa hai bisogno di una mano?":"Cosa vuoi organizzare oggi?"}</h2><p>{isCitizen?"Cinque percorsi chiari per i problemi più ricorrenti emersi nel quadro italiano del 2026.":"Cinque aree operative costruite attorno alle difficoltà concrete delle piccole imprese."}</p></div><div className="pi-work-grid">{sections.map(s=><button type="button" className="pi-work-card" key={s.n} onClick={()=>start(s.prompt)}><div className="pi-work-card-top"><span>{s.icon}</span><small>{s.n} / 05</small></div><h3>{s.title}</h3><p>{s.desc}</p><b>Apri la sezione <i>→</i></b></button>)}</div></section>
  <div className="pi-work-lower"><AgendaPanel kind={kind}/><section className="pi-work-assistant" id="pi-work-assistant"><div className="pi-work-section-heading"><span className="pi-kicker">{isCitizen?"ASSISTENTE PERSONALE":"ASSISTENTE AZIENDALE"}</span><h2>{isCitizen?"Raccontami cosa devi risolvere.":"Descrivi cosa deve fare la tua attività."}</h2><p>{isCitizen?"Ti aiuto a capire i passaggi, trovare riferimenti attendibili e preparare le comunicazioni.":"Ti aiuto a preparare risposte, bozze, procedure e prossime attività. Verifica sempre i dati prima di inviarli."}</p></div><Rimborso24Assistant/></section></div>
  <footer className="pi-work-footer"><a href="/">← Cambia profilo</a><span>© {new Date().getFullYear()} Portale Italia</span><a href="/chi-siamo">Chi siamo</a><a href="/fonti">Fonti e metodo</a><a href="/privacy">Privacy</a><a href="/termini">Termini</a><a href="mailto:smlquiz@virgilio.it">Contatti</a></footer>
 </main>;
}
export default function PortaleItaliaApp({mode="choice"}:{mode?:"choice"|"citizen"|"business"}){
 if(mode==="citizen"||mode==="business")return <ServiceWorkspace kind={mode}/>;
 return <main className="pd-choice-page">
  <header className="pd-choice-header"><a className="pd-brand" href="/"><span className="pd-logo"><BrandMark/></span><span><b>Portale Italia</b><small>Il tuo assistente digitale per l'Italia</small></span></a></header>
  <section className="pd-choice-content"><span className="pd-choice-kicker">BENVENUTO SU PORTALE ITALIA</span><h1>Come vuoi utilizzare il portale?</h1><p>Scegli il tuo profilo per entrare nell'area dedicata.</p>
   <div className="pd-choice-grid">
    <article className="pd-choice-card pd-choice-citizen"><div className="pd-choice-icon">👤</div><span className="pd-choice-tag">PER USO PERSONALE</span><h2>Cittadino</h2><p>Strumenti e assistenza digitale per gestire le esigenze della vita quotidiana.</p><ul><li>Assistente digitale</li><li>Supporto per rimborsi e reclami</li><li>Assistenza sanitaria e pratiche</li><li>Accesso gratuito</li></ul><a className="pd-choice-action citizen-action" href="/cittadino">Entra gratis <span>→</span></a></article>
    <article className="pd-choice-card pd-choice-business"><div className="pd-choice-icon">▦</div><span className="pd-choice-tag">PER ATTIVITÀ E PROFESSIONISTI</span><h2>Azienda</h2><p>Un'area professionale per organizzare richieste e attività della tua impresa.</p><ul><li>Area aziendale dedicata</li><li>Gestione delle pratiche</li><li>Strumenti per attività e team</li><li>Accesso tramite abbonamento</li></ul><a className="pd-choice-action business-action" href="/aziende">Continua per aziende <span>→</span></a></article>
   </div><small className="pd-choice-foot">Puoi tornare a questa scelta in qualsiasi momento.</small>
  </section><footer className="pd-choice-footer"><a href="/privacy">Privacy</a><a href="/termini">Termini</a><a href="mailto:smlquiz@virgilio.it">Contatti</a></footer>
 </main>;
}
