"use client";

import { useState } from "react";
import SpesaOffers from "@/components/spesa-offers";
import RealRecipes from "@/components/real-recipes";
import CityPicker from "@/components/city-picker";
import HouseBudget from "@/components/house-budget";

const sections = [
  { icon: "🛒", title: "Spesa", subtitle: "Confronta offerte e prezzi", color: "mint", detail: "Trova prezzi e offerte e prepara una spesa più conveniente." },
  { icon: "🏡", title: "Casa e coinquilini", subtitle: "Dividete le spese senza confusione", color: "peach", detail: "Tenete sotto controllo acquisti, quote e rimborsi della casa." },
  { icon: "🍳", title: "Cucina", subtitle: "Cosa preparare con quello che hai", color: "butter", detail: "Ricette pratiche e idee per usare meglio la spesa." },
  { icon: "🎓", title: "Quiz universitari", subtitle: "Allenati per gli esami", color: "lavender", detail: "Uno spazio dedicato allo studio e al ripasso." },
];

export default function FuorisedeApp() {
  const [active, setActive] = useState("Panoramica");
  const [city, setCity] = useState("Italia");

  return <main className="social-app hub-app">
    <header className="social-topbar">
      <a className="social-brand" href="#home"><span className="brand-symbol">P<span>.</span></span><span>PrezzoSpesa</span></a>
      <div className="topbar-right"><span className="profile-chip"><span className="avatar mint">P</span><span>La vita quotidiana, più semplice</span></span></div>
    </header>
    <div className="social-layout hub-layout" id="home">
      <aside className="left-sidebar">
        <CityPicker value={city} onChange={selected => setCity(selected.name)} onReset={() => setCity("Italia")} />
        <div className="side-label">MENU</div>
        {["Panoramica", "Spesa", "Casa e coinquilini", "Cucina", "Quiz universitari"].map((item, i) => <button key={item} className={active === item ? "side-link active" : "side-link"} onClick={() => setActive(item)}><span>{["⌂","🛒","🏡","🍳","🎓"][i]}</span>{item}</button>)}
        <div className="sidebar-bottom"><small className="side-legal"><a href="/chi-siamo">Chi siamo</a> · <a href="/guide">Guide</a> · <a href="/fonti">Fonti</a></small></div>
      </aside>
      {active === "Spesa" ? <SpesaOffers city={city} /> : active === "Cucina" ? <RealRecipes /> : active === "Casa e coinquilini" ? <HouseBudget /> : active === "Quiz universitari" ? <section className="main-feed real-section"><div className="eyebrow-social">STUDIO · QUIZ UNIVERSITARI</div><h1>Studia con più metodo.</h1><p className="real-intro">Uno spazio per esercitarti, verificare quello che sai e prepararti agli esami. Il catalogo universitario sarà collegato in una fase successiva.</p><div className="activity-empty"><b>Sezione in preparazione</b><p>Non mostriamo quiz dimostrativi: pubblicheremo contenuti quando saranno disponibili e verificati.</p></div></section> : <section className="main-feed hub-main">
        <div className="hub-hero"><div className="hub-hero-copy"><div className="eyebrow-social"><span className="online-dot" /> PREZZOSPESA · STRUMENTI QUOTIDIANI</div><h1>Meno sprechi.<br/><em>Più controllo.</em></h1><p>Abbiamo creato PrezzoSpesa per rendere più semplici le piccole decisioni di ogni giorno: fare la spesa, dividere i costi di casa e cucinare spendendo con attenzione.</p><div className="hub-hero-actions"><button onClick={() => setActive("Spesa")}>Inizia dalla spesa <span>→</span></button><span>Gratuito, pratico, senza complicazioni.</span></div></div><div className="hub-hero-art" aria-hidden="true"><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><div className="hero-sticker sticker-food">🛒<small>RISPARMIA</small></div><div className="hero-sticker sticker-home">🏡<small>CONDIVIDI</small></div><div className="hero-center">P<span>.</span></div></div></div>
        <div className="hub-section-heading"><div><div className="eyebrow-social">SCEGLI COSA TI SERVE</div><h2>Da dove vuoi iniziare?</h2></div><span className="hub-location">📍 {city}</span></div>
        <div className="hub-feature-grid">{sections.map((s, i) => <button className={"hub-feature feature-" + s.color} key={s.title} onClick={() => setActive(s.title === "Spesa" ? "Spesa" : s.title)}><span className="feature-icon">{s.icon}</span><b>{s.title}</b><small>{s.subtitle}</small><p>{s.detail}</p><i>Apri <strong>↗</strong></i></button>)}</div>
        <section className="hub-section-heading" style={{marginTop:28}}><div><div className="eyebrow-social">PERCHÉ ESISTE PREZZOSPESA</div><h2>Le spese quotidiane non dovrebbero essere un lavoro.</h2><p className="real-intro">Prezzi poco chiari, conti tra coinquilini e idee per i pasti fanno perdere tempo. Riuniamo strumenti semplici e informazioni verificabili in un unico spazio.</p></div></section>
        <div className="hub-feature-grid"><a className="hub-feature" href="/chi-siamo"><b>Chi siamo</b><p>La nostra idea, i nostri obiettivi e il modo in cui lavoriamo.</p><i>Scopri <strong>↗</strong></i></a><a className="hub-feature" href="/guide"><b>Guide pratiche</b><p>Consigli concreti per organizzare spesa, cucina e vita in casa.</p><i>Leggi le guide <strong>↗</strong></i></a></div>
      </section>}
      <aside className="right-sidebar"><div className="right-card welcome-card"><div className="welcome-art">✦</div><small>BENVENUTO SU PREZZOSPESA</small><h3>Le cose pratiche,<br/>fatte semplici.</h3><p>Un progetto per aiutarti a gestire meglio il budget quotidiano, senza complicarti la giornata.</p><a href="/come-funziona">Come funziona →</a></div><div className="right-footer"><a href="/chi-siamo">Chi siamo</a> · <a href="/fonti">Fonti</a> · <a href="/guide">Guide</a> · <a href="/privacy">Privacy</a></div></aside>
    </div>
    <footer className="hub-public-footer"><span>© {new Date().getFullYear()} PrezzoSpesa</span><nav><a href="/chi-siamo">Chi siamo</a><a href="/come-funziona">Come funziona</a><a href="/guide">Guide</a><a href="/fonti">Fonti</a><a href="/privacy">Privacy</a></nav></footer>
    <nav className="mobile-nav"><button className={active === "Panoramica" ? "selected" : ""} onClick={() => setActive("Panoramica")}><span>⌂</span>Home</button><button className={active === "Spesa" ? "selected" : ""} onClick={() => setActive("Spesa")}><span>🛒</span>Spesa</button><button className={active === "Casa e coinquilini" ? "selected" : ""} onClick={() => setActive("Casa e coinquilini")}><span>🏡</span>Casa</button><button className={active === "Cucina" ? "selected" : ""} onClick={() => setActive("Cucina")}><span>🍳</span>Cucina</button></nav>
  </main>;
}
