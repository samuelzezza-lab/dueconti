"use client";

import { useState } from "react";
import SpesaOffers from "@/components/spesa-offers";
import RealRecipes from "@/components/real-recipes";
import HouseBudget from "@/components/house-budget";

const sections = [
  { icon: "↗", title: "Spesa intelligente", subtitle: "Offerte e carrello", detail: "Confronta i prezzi e organizza la spesa senza perdere tempo.", tone: "blue" },
  { icon: "⌂", title: "Casa e coinquilini", subtitle: "Spese condivise", detail: "Un unico spazio per tenere sotto controllo i conti di casa.", tone: "lime" },
  { icon: "✳", title: "Cucina", subtitle: "Ricette e budget", detail: "Idee concrete per mangiare bene spendendo il giusto.", tone: "violet" },
  { icon: "▤", title: "Quiz universitari", subtitle: "Preparazione esami", detail: "Un'area dedicata allo studio e al ripasso universitario.", tone: "orange" },
];

export default function FuorisedeApp() {
  const [active, setActive] = useState("Panoramica");
  const [city, setCity] = useState("Italia");

  return <main className="social-app hub-app future-app">
    <header className="social-topbar future-topbar">
      <a className="social-brand" href="#home"><span className="brand-symbol">P</span><span>prezzospesa<span className="brand-period">.</span></span></a>
      <nav className="future-nav" aria-label="Navigazione principale">
        <button className={active === "Panoramica" ? "current" : ""} onClick={() => setActive("Panoramica")}>Panoramica</button>
        <button className={active === "Spesa" ? "current" : ""} onClick={() => setActive("Spesa")}>Spesa</button>
        <button className={active === "Casa e coinquilini" ? "current" : ""} onClick={() => setActive("Casa e coinquilini")}>Casa</button>
        <button className={active === "Cucina" ? "current" : ""} onClick={() => setActive("Cucina")}>Cucina</button>
        <button className={active === "Quiz universitari" ? "current" : ""} onClick={() => setActive("Quiz universitari")}>Studio</button>
      </nav>
      <div className="future-top-note"><span className="future-live-dot"/> Un progetto per la vita reale</div>
    </header>

    {active === "Spesa" ? <div className="future-content"><SpesaOffers city={city} /></div>
      : active === "Cucina" ? <div className="future-content"><RealRecipes /></div>
      : active === "Casa e coinquilini" ? <div className="future-content"><HouseBudget /></div>
      : active === "Quiz universitari" ? <section className="future-content future-placeholder"><div className="future-kicker">STUDIO, CON METODO</div><h1>Preparare un esame,<br/><em>un passo alla volta.</em></h1><p>Stiamo preparando uno spazio per esercitazioni, simulazioni e ripasso universitario. Il collegamento al catalogo dei quiz arriverà in una fase successiva.</p><div className="future-placeholder-card"><b>Area studio in preparazione</b><span>Nessun quiz dimostrativo o contenuto inventato: pubblicheremo la sezione quando sarà pronta.</span></div></section>
      : <div className="future-home" id="home">
        <section className="future-hero">
          <div className="future-hero-copy">
            <div className="future-kicker"><span className="future-live-dot"/> PIÙ CONTROLLO, MENO CONFUSIONE</div>
            <h1>La vita costa.<br/><em>Organizzarla</em> dovrebbe essere semplice.</h1>
            <p>PrezzoSpesa nasce per aiutare studenti, giovani e famiglie a gestire meglio le spese quotidiane: capire dove risparmiare, dividere i costi di casa e decidere cosa cucinare senza complicarsi la giornata.</p>
            <div className="future-hero-actions"><button onClick={() => setActive("Spesa")}>Inizia dalla spesa <span>↗</span></button><button className="future-secondary" onClick={() => setActive("Casa e coinquilini")}>Organizza casa</button></div>
            <div className="future-proof"><span>01 /</span> Strumenti pratici, non promesse.</div>
          </div>
          <div className="future-visual" aria-hidden="true">
            <div className="future-visual-grid"/>
            <div className="future-orb orb-a"/><div className="future-orb orb-b"/>
            <div className="future-glass-card card-main"><small>IL TUO QUOTIDIANO</small><strong>Più chiaro.<br/>Più leggero.</strong><span>Piccole decisioni, ogni giorno.</span><div className="future-bars"><i/><i/><i/><i/><i/><i/><i/></div></div>
            <div className="future-float float-one"><span>↘</span><b>Risparmia</b><small>confronta prima di comprare</small></div>
            <div className="future-float float-two"><span>⌂</span><b>Condividi</b><small>spese di casa senza caos</small></div>
            <div className="future-visual-caption">PROGETTATO PER LA VITA REALE <span>✳</span></div>
          </div>
        </section>

        <section className="future-purpose">
          <div><div className="future-kicker">PERCHÉ ESISTIAMO</div><h2>Le cose quotidiane<br/>non dovrebbero essere complicate.</h2></div>
          <p>Prezzi sparsi, spese divise a memoria, idee per cena all'ultimo minuto. Abbiamo creato PrezzoSpesa per riunire strumenti semplici che risolvono problemi concreti, senza chiederti di imparare a usare un'altra piattaforma complicata.</p>
        </section>

        <section className="future-tools">
          <div className="future-section-head"><div><div className="future-kicker">UN SOLO PUNTO DI PARTENZA</div><h2>Cosa vuoi sistemare oggi?</h2></div><span>STRUMENTI PREZZOSPESA / 01—04</span></div>
          <div className="future-tool-grid">{sections.map((s, i) => <button key={s.title} className={"future-tool tone-" + s.tone} onClick={() => setActive(s.title === "Spesa intelligente" ? "Spesa" : s.title === "Casa e coinquilini" ? "Casa e coinquilini" : s.title === "Cucina" ? "Cucina" : "Quiz universitari")}><div className="future-tool-top"><span className="future-tool-icon">{s.icon}</span><small>0{i+1}</small></div><div className="future-tool-copy"><b>{s.title}</b><span>{s.subtitle}</span><p>{s.detail}</p></div><span className="future-tool-arrow">↗</span></button>)}</div>
        </section>

        <section className="future-note"><span className="future-note-mark">“</span><div><div className="future-kicker">LA NOSTRA IDEA</div><h2>Meno tempo a rincorrere le spese.<br/><em>Più tempo per vivere.</em></h2></div><span className="future-note-side">PREZZOSPESA<br/>BUILT FOR EVERYDAY LIFE</span></section>
        <footer className="future-footer"><div className="future-footer-brand"><b>prezzospesa<span>.</span></b><p>Strumenti concreti per vivere meglio il quotidiano.</p></div><div className="future-footer-links"><a href="/chi-siamo">Chi siamo</a><a href="/guide">Guide e consigli</a><a href="/fonti">Fonti e metodo</a><a href="/contatti">Contatti</a><a href="/privacy">Privacy</a><a href="/cookie">Cookie</a></div><small>© {new Date().getFullYear()} PrezzoSpesa. Informazioni chiare, scelte consapevoli.</small></footer>
      </div>}
  </main>;
}
