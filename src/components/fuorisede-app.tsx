"use client";

import { useState } from "react";
import SpesaOffers from "@/components/spesa-offers";

const sections = [
  { icon: "🎓", title: "Università", subtitle: "Esami, appunti e quiz", color: "lavender", detail: "Preparati agli esami e organizza la sessione." },
  { icon: "🛒", title: "Spesa intelligente", subtitle: "Offerte e carrello", color: "mint", detail: "Confronta i prezzi e trova dove risparmiare." },
  { icon: "🍳", title: "Cucina", subtitle: "Ricette con il tuo budget", color: "butter", detail: "Idee semplici, veloci e senza svuotare il conto." },
  { icon: "🏡", title: "Casa e coinquilini", subtitle: "Spese e vita insieme", color: "peach", detail: "Dividete le spese e gestite la casa senza caos." },
];

const questions = [
  { category: "CASA", title: "Come dividete le bollette tra coinquilini?", replies: "18 risposte", color: "peach" },
  { category: "UNIVERSITÀ", title: "Qual è il metodo migliore per preparare 3 esami?", replies: "32 risposte", color: "lavender" },
  { category: "RISPARMIO", title: "Dove fate la spesa spendendo meno a Torino?", replies: "24 risposte", color: "mint" },
];

export default function FuorisedeApp() {
  const [active, setActive] = useState("Panoramica");
  const [city, setCity] = useState("Italia");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [joined, setJoined] = useState<string[]>([]);

  const filtered = sections.filter(s => (s.title + " " + s.subtitle).toLowerCase().includes(query.toLowerCase()));

  function openSection(title: string) {
    setActive(title.toLowerCase().includes("spesa") ? "Spesa" : title);
    if (!title.toLowerCase().includes("spesa")) setNotice(title + ": questa sezione è pronta per essere sviluppata con dati e funzioni reali.");
  }

  return <main className="social-app hub-app">
    <header className="social-topbar">
      <a className="social-brand" href="#home"><span className="brand-symbol">f<span>.</span></span><span>fuorisede</span></a>
      <label className="global-search"><span>⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Cerca esami, ricette, consigli, risparmio..." aria-label="Cerca" /></label>
      <div className="topbar-right"><button className="profile-chip" onClick={() => setNotice("I profili personali arriveranno con la registrazione.")}><span className="avatar mint">TU</span><span>Area personale</span><b>⌄</b></button></div>
    </header>

    <div className="social-layout hub-layout" id="home">
      <aside className="left-sidebar">
        <div className="city-switch"><span>📍</span><div><small>LA TUA CITTÀ</small><select value={city} onChange={e => setCity(e.target.value)} aria-label="Scegli città"><option>Italia</option><option>Torino</option><option>Bologna</option><option>Milano</option><option>Padova</option><option>Roma</option><option>Napoli</option></select></div><b>⌄</b></div>
        <div className="side-label">IL TUO FUORISEDE</div>
        {["Panoramica", "Università", "Spesa", "Cucina", "Casa e coinquilini"].map((item, i) => <button key={item} className={active === item ? "side-link active" : "side-link"} onClick={() => setActive(item)}><span>{["✦", "🎓", "🛒", "🍳", "🏡"][i]}</span>{item}</button>)}
        <div className="side-label community-label">SPAZI STUDENTI</div>
        <button className="community-link" onClick={() => setNotice("Community della tua città: in arrivo.")}><span className="community-icon lavender">💬</span><span>Community di {city}<small>Domande e consigli locali</small></span></button>
        <button className="community-link" onClick={() => setNotice("Gruppi di studio: in arrivo.")}><span className="community-icon butter">📚</span><span>Gruppi di studio<small>Trova compagni di sessione</small></span></button>
        <div className="sidebar-bottom"><div className="sidebar-promo"><span>✦</span><b>La vita fuori casa,<br/>un po' più semplice.</b><small>Tutto quello che serve agli studenti.</small></div><small className="side-legal">Informazioni · Privacy · Regole community</small></div>
      </aside>

      {active === "Spesa" ? <SpesaOffers city={city} onCityChange={setCity} /> : <section className="main-feed hub-main">
        <div className="hub-hero">
          <div className="hub-hero-copy"><div className="eyebrow-social"><span className="online-dot" /> IL TUO SPAZIO, FUORI CASA</div><h1>Fuori casa.<br/><em>Dentro la tua vita.</em></h1><p>Università, risparmio, cucina e persone con cui condividere il percorso. Tutto in un unico posto.</p><div className="hub-hero-actions"><button onClick={() => openSection("Università")}>Esplora la piattaforma <span>→</span></button><span>La community degli studenti italiani</span></div></div>
          <div className="hub-hero-art" aria-hidden="true"><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><div className="hero-sticker sticker-book">📚<small>STUDIA</small></div><div className="hero-sticker sticker-food">🍝<small>RISPARMIA</small></div><div className="hero-sticker sticker-home">🏡<small>VIVI</small></div><div className="hero-center">f<span>.</span></div></div>
        </div>

        <div className="hub-section-heading"><div><div className="eyebrow-social">TUTTO QUELLO CHE TI SERVE</div><h2>Da dove vuoi iniziare?</h2></div><span className="hub-location">📍 {city}</span></div>
        <div className="hub-feature-grid">{filtered.map((s, i) => <button className={"hub-feature feature-" + s.color} key={s.title} onClick={() => openSection(s.title)}><span className="feature-icon">{s.icon}</span><span className="feature-number">0{i + 1}</span><b>{s.title}</b><small>{s.subtitle}</small><p>{s.detail}</p><i>Apri sezione <strong>↗</strong></i></button>)}</div>
        {!filtered.length && <div className="empty-feed">Nessuna sezione trovata. Prova un'altra ricerca.</div>}

        <div className="hub-section-heading community-heading"><div><div className="eyebrow-social">VITA STUDENTESCA, SENZA FILTRI</div><h2>Parliamone.</h2><p>Dubbi pratici, dritte vere e risposte da chi vive la tua stessa esperienza.</p></div><button onClick={() => setNotice("La pubblicazione delle domande sarà attivata con gli account.")}>Fai una domanda <span>＋</span></button></div>
        <div className="question-list">{questions.map((q, i) => <button className="question-row" key={q.title} onClick={() => setNotice("Discussione demo: " + q.title)}><span className={"question-icon " + q.color}>{["🏠", "🎓", "💸"][i]}</span><span className="question-copy"><small>{q.category}</small><b>{q.title}</b><i>{q.replies}</i></span><span className="question-arrow">↗</span></button>)}</div>
        {notice && <div className="notice-bar"><span>✦ {notice}</span><button onClick={() => setNotice("")}>×</button></div>}
      </section>}

      <aside className="right-sidebar">
        <div className="right-card welcome-card"><div className="welcome-art">✦</div><small>BENVENUTO SU FUORISEDE</small><h3>Non devi<br/>fare tutto da solo.</h3><p>Un posto per chiedere, imparare, risparmiare e conoscere altri studenti.</p><button onClick={() => setNotice("Registrazione e profili personali: in sviluppo.")}>Crea il tuo spazio <span>→</span></button></div>
        <div className="right-card"><div className="right-card-title"><b>✨ In evidenza</b><button onClick={() => setNotice("La sezione esplora sarà disponibile presto.")}>Esplora</button></div>{[["Sessione invernale","Organizza lo studio"],["Vivere a Torino","Consigli della città"],["Ricette sotto 3€","Mangia bene, spendi meno"],["Primi giorni in casa","Guide per fuorisede"]].map(x => <button className="trend-row" key={x[0]} onClick={() => setNotice(x[0] + ": contenuti in arrivo.")}><span><b>{x[0]}</b><small>{x[1]}</small></span><i>↗</i></button>)}</div>
        <div className="right-card"><div className="right-card-title"><b>💚 Spazi da scoprire</b><button onClick={() => setNotice("Tutti gli spazi saranno presto esplorabili.")}>Tutti</button></div>{[["📚","Sessione senza panico","Studio"],["🍝","Ricette da fuorisede","Cucina"],["🏡","Coinquilini italiani","Casa"]].map(x => <div className="suggest-row" key={x[1]}><span className="community-icon mint">{x[0]}</span><span><b>{x[1]}</b><small>{x[2]}</small></span><button className={joined.includes(x[1]) ? "joined" : ""} onClick={() => setJoined(old => old.includes(x[1]) ? old.filter(v => v !== x[1]) : [...old, x[1]])}>{joined.includes(x[1]) ? "✓" : "+"}</button></div>)}</div>
        <div className="right-footer">Fuorisede · Un progetto per vivere meglio fuori casa.<br/>Anteprima dimostrativa · Funzioni e contenuti in sviluppo.</div>
      </aside>
    </div>

    <nav className="mobile-nav"><button className="selected" onClick={() => setActive("Panoramica")}><span>⌂</span>Home</button><button onClick={() => setActive("Università")}><span>🎓</span>Università</button><button className="mobile-create" onClick={() => setNotice("Le domande alla community saranno presto disponibili.")}><span>＋</span></button><button onClick={() => setActive("Spesa")}><span>🛒</span>Spesa</button><button onClick={() => setNotice("Area personale: in arrivo.")}><span>◉</span>Profilo</button></nav>
  </main>;
}
