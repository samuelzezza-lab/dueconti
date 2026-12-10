"use client";

import { useState } from "react";
import SpesaOffers from "@/components/spesa-offers";
import CityPicker from "@/components/city-picker";
import RealRecipes from "@/components/real-recipes";
import HouseBudget from "@/components/house-budget";
import RealActivities from "@/components/real-activities";

const sections = [
  { icon: "🎓", title: "Quiz universitari", subtitle: "Allenati per gli esami", color: "lavender", detail: "Quiz per materia, simulazioni e ripasso degli errori." },
  { icon: "🛒", title: "Spesa intelligente", subtitle: "Offerte e carrello", color: "mint", detail: "Confronta i prezzi e trova dove risparmiare." },
  { icon: "🍳", title: "Cucina", subtitle: "Ricette con il tuo budget", color: "butter", detail: "Idee semplici, veloci e senza svuotare il conto." },
  { icon: "🏡", title: "Casa e coinquilini", subtitle: "Scontrini e spese condivise", color: "peach", detail: "Scansiona gli scontrini, dividi i prodotti e tieni i conti in ordine." },
  { icon: "🎟️", title: "Attività", subtitle: "Eventi in programma in Italia", color: "butter", detail: "Concerti, serate, mostre, sport e iniziative vicino a te." },
];

export default function FuorisedeApp() {
  const [active, setActive] = useState("Panoramica");
  const [city, setCity] = useState("Italia");
  const [cityLat, setCityLat] = useState<number | null>(null);
  const [cityLon, setCityLon] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const filtered = sections.filter(s => (s.title + " " + s.subtitle).toLowerCase().includes(query.toLowerCase()));

  function openSection(title: string) {
    setActive(title.toLowerCase().includes("spesa") ? "Spesa" : title);
  }

  return <main className="social-app hub-app">
    <header className="social-topbar">
      <a className="social-brand" href="#home"><span className="brand-symbol">P<span>.</span></span><span>prezzospesa</span></a>
      <label className="global-search"><span>⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Cerca quiz, ricette, attività e risparmio..." aria-label="Cerca" /></label>
      <div className="topbar-right"><div className="profile-chip"><span className="avatar mint">P</span><span>PrezzoSpesa</span></div></div>
    </header>
    <div className="social-layout hub-layout" id="home">
      <aside className="left-sidebar">
        <CityPicker value={city} onChange={selected => { setCity(selected.name); setCityLat(selected.lat); setCityLon(selected.lon); }} onReset={() => { setCity("Italia"); setCityLat(null); setCityLon(null); }} />
        <div className="side-label">IL TUO SPAZIO</div>
        {["Panoramica", "Quiz universitari", "Spesa", "Cucina", "Casa e coinquilini", "Attività"].map((item, i) => <button key={item} className={active === item ? "side-link active" : "side-link"} onClick={() => setActive(item)}><span>{["✦", "🎓", "🛒", "🍳", "🏡", "🎟️"][i]}</span>{item}</button>)}
        <div className="sidebar-bottom"><div className="sidebar-promo"><span>✦</span><b>La vita di tutti i giorni,<br/>un po' più semplice.</b><small>Strumenti concreti per risparmiare e organizzarti.</small></div><small className="side-legal">Informazioni · Privacy · Fonti</small></div>
      </aside>
      {active === "Spesa" ? <SpesaOffers city={city} /> : active === "Cucina" ? <RealRecipes /> : active === "Casa e coinquilini" ? <HouseBudget /> : active === "Attività" ? <RealActivities city={city} lat={cityLat} lon={cityLon} /> : active === "Quiz universitari" ? <section className="main-feed real-section"><div className="eyebrow-social">STUDIO · QUIZ UNIVERSITARI</div><h1>Preparati agli esami, <em>un quiz alla volta.</em></h1><p className="real-intro">Qui troverai esercitazioni per materia, simulazioni d'esame, flashcard e ripasso degli errori. La sezione è pronta come spazio dedicato: collegheremo in seguito il catalogo dei quiz di SMLQUIZ, senza mostrare elenchi di università o sedi.</p><div className="activity-empty"><b>Area quiz in preparazione</b><p>Stiamo preparando il collegamento al catalogo delle materie e alle domande. Non ci sono ancora quiz finti o contenuti dimostrativi.</p></div></section> : <section className="main-feed hub-main">
        <div className="hub-hero"><div className="hub-hero-copy"><div className="eyebrow-social"><span className="online-dot" /> IL TUO SPAZIO, OGNI GIORNO</div><h1>La vita di tutti i giorni.<br/><em>Più semplice.</em></h1><p>Quiz universitari, risparmio, cucina, gestione della casa e attività da fare in città. Tutto in un unico posto.</p><div className="hub-hero-actions"><button onClick={() => openSection("Quiz universitari")}>Scopri i quiz <span>→</span></button><span>Strumenti concreti per tutti i giorni</span></div></div><div className="hub-hero-art" aria-hidden="true"><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><div className="hero-sticker sticker-book">📚<small>STUDIA</small></div><div className="hero-sticker sticker-food">🍝<small>RISPARMIA</small></div><div className="hero-sticker sticker-home">🏡<small>ORGANIZZA</small></div><div className="hero-center">P<span>.</span></div></div></div>
        <div className="hub-section-heading"><div><div className="eyebrow-social">TUTTO QUELLO CHE TI SERVE</div><h2>Da dove vuoi iniziare?</h2></div><span className="hub-location">📍 {city}</span></div>
        <div className="hub-feature-grid">{filtered.map((s, i) => <button className={"hub-feature feature-" + s.color} key={s.title} onClick={() => openSection(s.title)}><span className="feature-icon">{s.icon}</span><span className="feature-number">0{i + 1}</span><b>{s.title}</b><small>{s.subtitle}</small><p>{s.detail}</p><i>Apri sezione <strong>↗</strong></i></button>)}</div>
        {!filtered.length && <div className="empty-feed">Nessuna sezione trovata. Prova un'altra ricerca.</div>}
      </section>}
      <aside className="right-sidebar"><div className="right-card welcome-card"><div className="welcome-art">✦</div><small>BENVENUTO SU PREZZOSPESA</small><h3>Risparmia, organizza<br/>e scopri ogni giorno.</h3><p>Strumenti pratici per studiare, risparmiare, cucinare e scoprire cosa succede in città.</p><span className="account-status">Account personali in preparazione</span></div><div className="right-footer">PrezzoSpesa · Le attività pubblicate avranno data, luogo e fonte verificabile.</div></aside>
    </div>
    <nav className="mobile-nav"><button className={active === "Panoramica" ? "selected" : ""} onClick={() => setActive("Panoramica")}><span>⌂</span>Home</button><button className={active === "Quiz universitari" ? "selected" : ""} onClick={() => setActive("Quiz universitari")}><span>🎓</span>Quiz</button><button className={active === "Attività" ? "selected" : ""} onClick={() => setActive("Attività")}><span>🎟️</span>Attività</button><button className={active === "Spesa" ? "selected" : ""} onClick={() => setActive("Spesa")}><span>🛒</span>Spesa</button><button className={active === "Casa e coinquilini" ? "selected" : ""} onClick={() => setActive("Casa e coinquilini")}><span>🏡</span>Casa</button></nav>
  </main>;
}
