"use client";

import { useState } from "react";
import Rimborso24Assistant from "@/components/rimborso24-assistant";

const services = [
  { n:"01", icon:"€", title:"Recupero dei soldi", desc:"Rimborsi, disservizi, addebiti e reclami. Capisci cosa puoi chiedere e prepara la pratica.", prompt:"Ho avuto un disservizio e voglio capire se posso ottenere un rimborso." },
  { n:"02", icon:"▤", title:"Controllo bollette", desc:"Leggi una bolletta, individua voci poco chiare e prepara una contestazione.", prompt:"Voglio controllare una bolletta e capire se ci sono costi anomali." },
  { n:"03", icon:"✚", title:"Assistenza sanitaria", desc:"Informazioni su visite, esami, liste d’attesa, documenti e diritti del paziente.", prompt:"Ho bisogno di capire come ottenere una visita o un esame tramite il servizio sanitario." },
  { n:"04", icon:"⌕", title:"Controllo preventivi", desc:"Esamina preventivi di officine, dentisti e tecnici. Evidenzia costi e voci da chiarire.", prompt:"Voglio controllare un preventivo e capire se i costi sono giustificati." },
  { n:"05", icon:"▣", title:"Pratiche burocratiche", desc:"Individua la procedura, prepara i documenti e compila una bozza da verificare.", prompt:"Devo svolgere una pratica burocratica e voglio essere guidato passo dopo passo." }
];

export default function PortaleItaliaApp() {
  const [selected, setSelected] = useState("");
  return <div className="pi-new">
    <header className="pi-new-header">
      <a className="pi-new-brand" href="/"><span className="pi-new-mark">PI</span><span>PORTALE <b>ITALIA</b></span></a>
      <span className="pi-new-free">ASSISTENTE GRATUITO</span>
    </header>
    <main>
      <section className="pi-new-hero">
        <div className="pi-new-hero-copy">
          <span className="pi-new-eyebrow"><i/> IL TUO ASSISTENTE PERSONALE</span>
          <h1>Tu racconti il problema.<br/><em>Al resto pensiamo noi.</em></h1>
          <p>Un unico assistente per recuperare soldi, controllare bollette, capire pratiche e risolvere problemi quotidiani. Niente moduli da cercare, niente procedure da capire da solo.</p>
          <a href="#assistente" className="pi-new-cta">Parla con l’assistente <span>↓</span></a>
          <div className="pi-new-proof"><span>✓</span> Gratuito <span>·</span> Semplice <span>·</span> Fonti ufficiali</div>
        </div>
        <div className="pi-new-robot-wrap" aria-label="Illustrazione del robot assistente di Portale Italia">
          <div className="pi-new-glow"/>
          <div className="pi-new-orbit pi-new-orbit-a"/>
          <div className="pi-new-orbit pi-new-orbit-b"/>
          <div className="pi-new-robot">
            <div className="pi-new-antenna"><i/></div>
            <div className="pi-new-robot-head">
              <div className="pi-new-ear left"/><div className="pi-new-ear right"/>
              <div className="pi-new-face"><i/><i/><b/></div>
              <div className="pi-new-cheek left"/><div className="pi-new-cheek right"/>
            </div>
            <div className="pi-new-neck"/>
            <div className="pi-new-body"><span>PI</span><i/></div>
            <div className="pi-new-arm left"/><div className="pi-new-arm right"/>
          </div>
          <div className="pi-new-float pi-new-float-one"><b>✓</b> Ci penso io</div>
          <div className="pi-new-float pi-new-float-two"><b>✦</b> Sempre al tuo fianco</div>
        </div>
      </section>
      <section className="pi-new-services" id="servizi">
        <div className="pi-new-section-head"><span className="pi-new-eyebrow">COSA PUOI FARE</span><h2>Cinque problemi.<br/><em>Un solo assistente.</em></h2><p>Scegli da dove iniziare oppure racconta direttamente cosa ti serve.</p></div>
        <div className="pi-new-service-grid">
          {services.map(s=><button type="button" className={selected===s.n?"pi-new-service is-selected":"pi-new-service"} key={s.n} onClick={()=>{setSelected(s.n);window.dispatchEvent(new CustomEvent("portale-prompt",{detail:s.prompt}));document.getElementById("assistente")?.scrollIntoView({behavior:"smooth"});}}>
            <span className="pi-new-service-top"><i>{s.icon}</i><small>{s.n}</small></span><h3>{s.title}</h3><p>{s.desc}</p><b>Chiedi all’assistente <span>→</span></b>
          </button>)}
        </div>
      </section>
      <section className="pi-new-assistant-section" id="assistente">
        <div className="pi-new-assistant-intro"><span className="pi-new-eyebrow">IL TUO PUNTO DI PARTENZA</span><h2>Da qui, ci pensa <em>Portale Italia.</em></h2><p>Scrivi con parole tue. L’assistente analizza la situazione, cerca le regole e le fonti pertinenti e prepara i passaggi e i documenti necessari.</p></div>
        <Rimborso24Assistant/>
      </section>
      <section className="pi-new-promise"><div className="pi-new-promise-icon">♡</div><div><span className="pi-new-eyebrow">IL NOSTRO IMPEGNO</span><h2>Meno complicazioni.<br/>Più cose risolte.</h2><p>Portale Italia vuole trasformare procedure complicate in azioni semplici. Quando un’operazione richiede accesso personale o una conferma legale, ti guideremo senza chiederti password o codici riservati in chat.</p></div></section>
    </main>
    <footer className="pi-new-footer"><a className="pi-new-brand" href="/"><span className="pi-new-mark">PI</span><span>PORTALE <b>ITALIA</b></span></a><p>Un aiuto pratico, gratuito e trasparente.</p><nav><a href="/chi-siamo">Chi siamo</a><a href="/guide">Guide pratiche</a><a href="/fonti">Fonti e metodo</a><a href="/privacy">Privacy</a><a href="/termini">Termini</a><a href="mailto:smlquiz@virgilio.it">Contatti</a></nav><small>© {new Date().getFullYear()} Portale Italia</small></footer>
  </div>;
}
