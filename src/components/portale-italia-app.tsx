"use client";

import { useState } from "react";
import Rimborso24Assistant from "@/components/rimborso24-assistant";

const services = [
  { id:"appointments", icon:"✉", title:"Prenotazioni", sub:"(Poste, Banche, PA)", color:"gold", prompt:"Aiutami a trovare il canale ufficiale per prenotare un appuntamento alle Poste." },
  { id:"health", icon:"✚", title:"Assistente", sub:"Sanitario", color:"rose", prompt:"Ho bisogno di assistenza per una visita o un esame sanitario." },
  { id:"refunds", icon:"▤", title:"Recupero Soldi", sub:"e Rimborsi", color:"blue", prompt:"Ho avuto un disservizio e voglio capire se posso ottenere un rimborso." },
  { id:"bureaucracy", icon:"⚖", title:"Pratiche", sub:"Burocratiche", color:"green", prompt:"Devo svolgere una pratica burocratica e voglio essere guidato passo dopo passo." },
  { id:"quotes", icon:"🔧", title:"Controllo", sub:"Preventivi", color:"purple", prompt:"Voglio controllare un preventivo e capire se i costi sono giustificati." },
];

function BrandMark(){return <svg viewBox="0 0 64 54" aria-hidden="true"><path d="M5 42C12 21 24 7 39 5c8-1 14 2 19 8-11-5-21 0-28 9-5 7-9 15-12 24Z" fill="#079b58"/><path d="M16 48C22 30 33 16 47 12c6-2 11-1 15 2-10-1-18 6-24 16-4 6-7 12-9 18Z" fill="#ed3342"/><path d="M2 47c5-2 9-5 13-9l-3 10H2Z" fill="#079b58"/></svg>}
function Robot(){return <svg className="pd-robot" viewBox="0 0 270 250" role="img" aria-label="Robot assistente di Portale Italia">
  <defs><linearGradient id="rb" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#b9d8f3"/></linearGradient><linearGradient id="face" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#073d77"/><stop offset="1" stopColor="#071d48"/></linearGradient></defs>
  <ellipse cx="136" cy="228" rx="91" ry="13" fill="#24639a" opacity=".16"/>
  <path d="M90 164Q65 174 59 210q-2 15 14 17h120q15-2 13-17-5-35-31-46Z" fill="url(#rb)" stroke="#77a8d1" strokeWidth="5"/>
  <path d="M108 176h55v39h-55z" rx="12" fill="#fff"/><path d="M115 183h40v26h-40z" fill="#fff"/><path d="M118 186h12v20h-12z" fill="#079b58"/><path d="M130 186h12v20h-12z" fill="#fff"/><path d="M142 186h12v20h-12z" fill="#ed3342"/>
  <path d="M73 174q-25 4-33 31-4 14 10 18l21-4 14-35Z" fill="url(#rb)" stroke="#77a8d1" strokeWidth="5"/><path d="M193 174q25 4 33 31 4 14-10 18l-21-4-14-35Z" fill="url(#rb)" stroke="#77a8d1" strokeWidth="5"/>
  <path d="M111 70V47q0-12 12-12h25q12 0 12 12v23" fill="none" stroke="#77a8d1" strokeWidth="7" strokeLinecap="round"/><circle cx="136" cy="28" r="10" fill="#13a9ff" stroke="#fff" strokeWidth="5"/>
  <rect x="36" y="61" width="200" height="132" rx="58" fill="url(#rb)" stroke="#78a8d1" strokeWidth="6"/>
  <rect x="55" y="78" width="162" height="98" rx="42" fill="url(#face)"/>
  <path d="M86 119q15-28 30 0M155 119q15-28 30 0" fill="none" stroke="#46d8ff" strokeWidth="10" strokeLinecap="round"/>
  <path d="M112 143q24 19 48 0" fill="none" stroke="#46d8ff" strokeWidth="6" strokeLinecap="round"/>
  <rect x="25" y="104" width="20" height="48" rx="10" fill="#2c78bc"/><rect x="227" y="104" width="20" height="48" rx="10" fill="#2c78bc"/>
  <path d="M213 151q22-4 29-24 4-11 13-8 9 4 4 15-9 24-33 32Z" fill="url(#rb)" stroke="#77a8d1" strokeWidth="4"/>
  <path d="M245 130q-5-15 2-19 8-4 11 7l4 15q1 12-10 15l-16-2q-10-2-8-12 2-8 10-7Z" fill="#eaf5ff" stroke="#77a8d1" strokeWidth="3"/>
</svg>}
function Colosseum(){return <svg className="pd-colosseum" viewBox="0 0 380 250" aria-hidden="true">
 <defs><linearGradient id="stone" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#e9b77f"/><stop offset="1" stopColor="#a96942"/></linearGradient></defs>
 <path d="M34 224 54 68q130-75 267 0l23 156Z" fill="url(#stone)" stroke="#a76b47" strokeWidth="5"/>
 <path d="M48 91q135-73 279 0M40 143q145-57 294 0M34 194q155-45 306 0" fill="none" stroke="#8d5739" strokeWidth="9"/>
 {Array.from({length:11},(_,i)=><g key={i} fill="#654b3e"><path d={`M${58+i*27} 106v-17q0-15 10-15t10 15v17z`}/><path d={`M${53+i*28} 160v-20q0-17 11-17t11 17v20z`}/><path d={`M${48+i*29} 213v-21q0-18 12-18t12 18v21z`}/></g>)}
 <path d="M28 224h328" stroke="#98613e" strokeWidth="8"/><path d="M73 58q115-68 234 0" fill="none" stroke="#f4d2a7" strokeWidth="7"/>
</svg>}

export default function PortaleItaliaApp(){
 const [audience,setAudience]=useState<"citizen"|"business"|null>(null);
 const [active,setActive]=useState("Assistente AI");
 if(audience===null) return <main className="pd-choice-page">
  <header className="pd-choice-header"><a className="pd-brand" href="/"><span className="pd-logo"><BrandMark/></span><span><b>Portale Italia</b><small>Il tuo assistente digitale per l'Italia</small></span></a></header>
  <section className="pd-choice-content"><span className="pd-choice-kicker">BENVENUTO SU PORTALE ITALIA</span><h1>Come vuoi utilizzare il portale?</h1><p>Scegli il tuo profilo per entrare nell'area dedicata.</p>
   <div className="pd-choice-grid">
    <article className="pd-choice-card pd-choice-citizen"><div className="pd-choice-icon">👤</div><span className="pd-choice-tag">PER USO PERSONALE</span><h2>Cittadino</h2><p>Strumenti e assistenza digitale per gestire le esigenze della vita quotidiana.</p><ul><li>Assistente digitale</li><li>Supporto per rimborsi e reclami</li><li>Assistenza sanitaria e pratiche</li><li>Accesso gratuito</li></ul><button onClick={()=>setAudience("citizen")}>Entra gratis <span>→</span></button></article>
    <article className="pd-choice-card pd-choice-business"><div className="pd-choice-icon">▦</div><span className="pd-choice-tag">PER ATTIVITÀ E PROFESSIONISTI</span><h2>Azienda</h2><p>Un'area professionale per organizzare richieste e attività della tua impresa.</p><ul><li>Area aziendale dedicata</li><li>Gestione delle pratiche</li><li>Strumenti per attività e team</li><li>Accesso tramite abbonamento</li></ul><button onClick={()=>setAudience("business")}>Continua per aziende <span>→</span></button></article>
   </div><small className="pd-choice-foot">Puoi tornare a questa scelta in qualsiasi momento.</small>
  </section><footer className="pd-choice-footer"><a href="/privacy">Privacy</a><a href="/termini">Termini</a><a href="mailto:smlquiz@virgilio.it">Contatti</a></footer>
 </main>;
 if(audience==="business") return <main className="pd-business-page"><header className="pd-choice-header"><a className="pd-brand" href="/"><span className="pd-logo"><BrandMark/></span><span><b>Portale Italia</b><small>Area aziende</small></span></a><button onClick={()=>setAudience(null)}>← Cambia profilo</button></header><section className="pd-business-content"><span className="pd-choice-kicker">PORTALE ITALIA · AZIENDE</span><h1>Il portale per la tua attività.</h1><p>L'area aziende sarà accessibile con un abbonamento. Stiamo preparando l'attivazione degli account professionali.</p><div className="pd-business-plan"><span>ABBONAMENTO AZIENDALE</span><h2>Accesso professionale</h2><ul><li>Spazio dedicato alla tua azienda</li><li>Gestione organizzata delle richieste</li><li>Strumenti professionali in un'unica area</li></ul><p className="pd-billing-note">Prezzi, pagamento ricorrente e attivazione saranno mostrati prima della sottoscrizione. Al momento il checkout non è ancora attivo.</p><a href="mailto:smlquiz@virgilio.it?subject=Accesso%20aziendale%20Portale%20Italia">Richiedi informazioni per aziende →</a></div><button className="pd-back-choice" onClick={()=>setAudience(null)}>Torna alla scelta profilo</button></section></main>;

 const start=(prompt:string)=>{setActive("Assistente AI");window.dispatchEvent(new CustomEvent("portale-prompt",{detail:prompt}));document.getElementById("pd-chat")?.scrollIntoView({behavior:"smooth",block:"center"});};
 const nav=["Assistente AI","Le mie pratiche","Documenti","Notifiche","Impostazioni"];
 return <div className="pd-shell">
  <header className="pd-topbar">
   <a className="pd-brand" href="/"><span className="pd-logo"><BrandMark/></span><span><b>Portale Italia</b><small>Il tuo assistente digitale per l'Italia</small></span></a>
   <nav className="pd-main-nav"><button className="selected" onClick={()=>setActive("Assistente AI")}>⌂ <span>Home</span></button><button onClick={()=>document.getElementById("pd-services")?.scrollIntoView({behavior:"smooth"})}>Servizi <span className="pd-chevron">⌄</span></button><button onClick={()=>setActive("Il mio Portale")}>Il mio Portale</button><button onClick={()=>setActive("Aiuto")}>Aiuto</button></nav>
   <div className="pd-top-actions"><button className="pd-bell" aria-label="Notifiche" onClick={()=>setActive("Notifiche")}>♧</button><button className="pd-profile" onClick={()=>setActive("Impostazioni")}><span>👤</span><b>Area cittadino</b><i>⌄</i></button></div>
  </header>
  <div className="pd-layout">
   <aside className="pd-sidebar">
    <button className="pd-new-request" onClick={()=>start("Ciao, ho una nuova richiesta. Puoi aiutarmi?")}>Nuova richiesta <b>＋</b></button>
    <nav>{nav.map((n,i)=><button key={n} className={active===n?"active":""} onClick={()=>{setActive(n);if(n==="Assistente AI")document.getElementById("pd-chat")?.scrollIntoView({behavior:"smooth"});}}><span>{["☻","▧","▤","♧","⚙"][i]}</span>{n}{n==="Notifiche"?<i>2</i>:null}</button>)}</nav>
    <div className="pd-privacy-card"><span>🛡</span><b>I tuoi dati sono<br/>al sicuro</b><p>Rispetto della privacy GDPR e attenzione ai tuoi dati.</p><a href="/privacy">Scopri di più →</a></div>
    <div className="pd-slogan"><BrandMark/><i>Più semplice.<br/>Più veloce.<br/>Per tutti.</i></div>
   </aside>
   <main className="pd-main">
    <section className="pd-hero">
     <div className="pd-hero-art"><div className="pd-skyline"/><Colosseum/><Robot/></div>
     <div className="pd-greeting"><h1>Ciao!</h1><h2>Dimmi cosa vuoi fare, e ci penso io.</h2><p>Ad esempio: “Prenotami un appuntamento alle Poste a Torino” oppure “Controlla la mia bolletta”</p></div>
    </section>
    <section className="pd-services" id="pd-services"><h2><span>⚡</span> I nostri servizi principali</h2><div className="pd-service-row">{services.map(s=><button key={s.id} className={"pd-service "+s.color} onClick={()=>start(s.prompt)}><span>{s.icon}</span><b>{s.title}<br/>{s.sub}</b><i>›</i></button>)}</div></section>
    <section className="pd-chat-panel" id="pd-chat"><Rimborso24Assistant/></section>
   </main>
   <aside className="pd-rightbar">
    <section className="pd-progress-card"><h2>Come funziona</h2><ol><li className="done"><b>1</b><span>Descrivi la tua esigenza</span></li><li className="done"><b>2</b><span>L’assistente analizza la richiesta</span></li><li><b>3</b><span>Controlla fonti e passaggi</span></li><li><b>4</b><span>Decidi tu come procedere</span></li></ol><small>Le azioni disponibili dipendono dai servizi e dai collegamenti realmente attivi.</small></section>
    
    <section className="pd-benefits"><h2>I tuoi vantaggi</h2><p>✓ <span>Accesso gratuito</span></p><p>✓ <span>Informazioni pratiche</span></p><p>✓ <span>Fonti verificabili</span></p></section>
    <section className="pd-secure"><span>♙</span><b>Privacy e sicurezza</b><small>Non condividere password o codici riservati in chat.</small></section>
   </aside>
  </div>
  <footer className="pd-footer"><button type="button" onClick={()=>setAudience(null)}>Cambia profilo</button><span>© {new Date().getFullYear()} Portale Italia</span><a href="/chi-siamo">Chi siamo</a><a href="/fonti">Fonti e metodo</a><a href="/privacy">Privacy</a><a href="/termini">Termini</a><a href="mailto:smlquiz@virgilio.it">Contatti</a></footer>
 </div>;
}
