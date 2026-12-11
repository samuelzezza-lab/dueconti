"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

// Keep the initial mobile bundle lean: load each tool only when the user opens it.
const SpesaOffers = dynamic(() => import("@/components/spesa-offers"), { loading: () => null });
const CartComparator = dynamic(() => import("@/components/cart-comparator"), { loading: () => null });
const HouseBudget = dynamic(() => import("@/components/house-budget"), { loading: () => null });
const FinanceDashboard = dynamic(() => import("@/components/finance-dashboard"), { loading: () => null });
const HomeOrganizer = dynamic(() => import("@/components/home-organizer"), { loading: () => null });
const QuizUniversitari = dynamic(() => import("@/components/quiz-universitari"), { loading: () => null });
const AuthPanel = dynamic(() => import("@/components/auth-panel"), { loading: () => null });
import { readGuestSession, startGuestSession } from "@/lib/guest-session";
import { readSamuelSession, SAMUEL_SESSION_KEY } from "@/lib/samuel-auth";

type Pathway = "daily" | "student";
const PATHWAY_KEY = "samuel-pathway-v1";

export default function FuorisedeApp() {
  const [active, setActive] = useState("Panoramica");
  const [city, setCity] = useState("");
  const [cityLatitude, setCityLatitude] = useState<number | null>(null);
  const [cityLongitude, setCityLongitude] = useState<number | null>(null);
  const [pathway, setPathway] = useState<Pathway | null>(null);
  const [ready, setReady] = useState(false);
  const [sectionHistory, setSectionHistory] = useState<string[]>([]);
  // Keep visited tool panels mounted: switching tabs must not reload/reset their state.
  const [visitedSections, setVisitedSections] = useState<string[]>(["Panoramica"]);
  const [guestExpiresAt, setGuestExpiresAt] = useState<number | null>(null);
  const [lockedSection, setLockedSection] = useState<string | null>(null);

  const navigateSection = (next: string) => {
    if (next === active) return;
    const requiresAccount = next === "Finanze" || next === "Casa e coinquilini";
    const hasAccount = Boolean(readSamuelSession());
    if (requiresAccount && !hasAccount) { setLockedSection(next); return; }
    if (!hasAccount && !readGuestSession() && !(guestExpiresAt && guestExpiresAt > Date.now())) {
      setPathway(null); setActive("Panoramica"); setSectionHistory([]);
      return;
    }
    setSectionHistory(previous => [...previous, active]);
    setVisitedSections(previous => previous.includes(next) ? previous : [...previous, next]);
    setActive(next);
  };
  const goToPreviousSection = () => {
    const previous = sectionHistory[sectionHistory.length - 1] || "Panoramica";
    setSectionHistory(items => items.slice(0, -1));
    setVisitedSections(items => items.includes(previous) ? items : [...items, previous]);
    setActive(previous);
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PATHWAY_KEY);
      const guest = readGuestSession();
      const signedIn = Boolean(readSamuelSession());
      if (guest) setGuestExpiresAt(guest.expiresAt);
      const requestedSection = new URLSearchParams(window.location.search).get("section");
      if (requestedSection && !guest && !signedIn) setGuestExpiresAt(startGuestSession().expiresAt);
      if (requestedSection === "Quiz universitari") {
        setVisitedSections(items => items.includes("Quiz universitari") ? items : [...items, "Quiz universitari"]);
        setPathway("student");
        setActive("Quiz universitari");
      } else if (requestedSection === "Finanze") {
        setVisitedSections(items => items.includes("Finanze") ? items : [...items, "Finanze"]);
        setPathway(saved === "student" ? "student" : "daily");
        if (signedIn) setActive("Finanze"); else setLockedSection("Finanze");
      } else if (requestedSection === "Coinquilini") {
        setVisitedSections(items => items.includes("Casa e coinquilini") ? items : [...items, "Casa e coinquilini"]);
        setPathway("student");
        if (signedIn) setActive("Casa e coinquilini"); else setLockedSection("Casa e coinquilini");
      }
      const savedCity = localStorage.getItem("samuel-city-v1");
      const savedCoordinates = localStorage.getItem("samuel-city-coordinates-v1");
      if ((saved === "daily" || saved === "student") && (guest || signedIn)) setPathway(saved);
      else if (saved === "daily" || saved === "student") localStorage.removeItem(PATHWAY_KEY);
      if (savedCity && savedCity !== "Italia") setCity(savedCity);
      else if (savedCity === "Italia") localStorage.removeItem("samuel-city-v1");
      if (savedCoordinates) {
        const parsed = JSON.parse(savedCoordinates) as { latitude?: number; longitude?: number };
        if (typeof parsed.latitude === "number" && typeof parsed.longitude === "number") {
          setCityLatitude(parsed.latitude);
          setCityLongitude(parsed.longitude);
        }
      }
    } catch {}
    setReady(true);
  }, []);

  const choosePathway = (value: Pathway) => {
    const signedIn = Boolean(readSamuelSession());
    const guest = signedIn ? null : startGuestSession();
    setGuestExpiresAt(guest?.expiresAt ?? null);
    setPathway(value);
    setActive("Panoramica");
    setSectionHistory([]);
    try { localStorage.setItem(PATHWAY_KEY, value); } catch {}
  };
  useEffect(() => {
    const syncSession = () => {
      if (readSamuelSession()) {
        setGuestExpiresAt(null);
        return;
      }
      setGuestExpiresAt(null);
      setLockedSection(null);
      setSectionHistory([]);
      setActive("Panoramica");
      setPathway(null);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === SAMUEL_SESSION_KEY) syncSession();
    };
    window.addEventListener("samuel:authenticated", syncSession);
    window.addEventListener("samuel:session-changed", syncSession);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("samuel:authenticated", syncSession);
      window.removeEventListener("samuel:session-changed", syncSession);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const changeCity = (value: string, coordinates: { latitude: number; longitude: number } | null) => {
    setCity(value);
    setCityLatitude(coordinates?.latitude ?? null);
    setCityLongitude(coordinates?.longitude ?? null);
    try {
      if (value) {
        localStorage.setItem("samuel-city-v1", value);
        if (coordinates) localStorage.setItem("samuel-city-coordinates-v1", JSON.stringify(coordinates));
        else localStorage.removeItem("samuel-city-coordinates-v1");
      } else {
        localStorage.removeItem("samuel-city-v1");
        localStorage.removeItem("samuel-city-coordinates-v1");
      }
    } catch {}
  };

  const changePathway = () => {
    setPathway(null);
    setActive("Panoramica");
    setSectionHistory([]);
    try { localStorage.removeItem(PATHWAY_KEY); } catch {}
  };

  const nav = pathway === "student"
    ? [{ label: "Panoramica", key: "Panoramica" }, { label: "Spesa", key: "Spesa" }, { label: "Coinquilini", key: "Casa e coinquilini" }, { label: "Confronta carrello", key: "Confronta carrello" }, { label: "Quiz", key: "Quiz universitari" }, { label: "Finanze", key: "Finanze" }]
    : [{ label: "Panoramica", key: "Panoramica" }, { label: "Spesa", key: "Spesa" }, { label: "Casa organizzata", key: "Casa organizzata" }, { label: "Confronta carrello", key: "Confronta carrello" }, { label: "Finanze", key: "Finanze" }];

  const tools = pathway === "student"
    ? [
      { icon: "↗", title: "Spesa intelligente", subtitle: "Offerte e carrello", detail: "Confronta i prezzi e organizza la spesa senza perdere tempo.", key: "Spesa" },
      { icon: "⌂", title: "Coinquilini", subtitle: "Spese condivise", detail: "Dividi le spese e tieni sotto controllo i conti della casa.", key: "Casa e coinquilini" },
      { icon: "▦", title: "Confronta carrello", subtitle: "Trova dove risparmi", detail: "Inserisci la tua lista e confronta quanto spenderesti nei diversi supermercati.", key: "Confronta carrello" },
      { icon: "▤", title: "Quiz universitari", subtitle: "Preparazione esami", detail: "Esercitazioni a tempo con domande della materia selezionata.", key: "Quiz universitari" },
      { icon: "€", title: "Finanze", subtitle: "Budget personale e condiviso", detail: "Gestisci entrate, spese, obiettivi e bilanci insieme alle persone che scegli.", key: "Finanze" },
    ]
    : [
      { icon: "↗", title: "Spesa intelligente", subtitle: "Offerte e carrello", detail: "Confronta i prezzi e organizza la spesa senza perdere tempo.", key: "Spesa" },
      { icon: "⌂", title: "Casa organizzata", subtitle: "Turni e calendario", detail: "Dividi le attività, assegna i turni e condividi gli impegni.", key: "Casa organizzata" },
      { icon: "▦", title: "Confronta carrello", subtitle: "Trova dove risparmi", detail: "Inserisci la tua lista e confronta quanto spenderesti nei diversi supermercati.", key: "Confronta carrello" },
      { icon: "€", title: "Finanze", subtitle: "Budget personale e condiviso", detail: "Gestisci entrate, spese, obiettivi e bilanci insieme alle persone che scegli.", key: "Finanze" },
    ];

  if (!ready) return <main className="social-app hub-app future-app">
    <div className="future-home">
      <section className="future-hero">
        <div className="future-hero-copy">
          <div className="future-kicker">SAMUEL · STRUMENTI PER LA VITA QUOTIDIANA</div>
          <h1>La vita costa.<br/><em>Organizzarla</em> dovrebbe essere semplice.</h1>
          <p>Samuel riunisce strumenti pratici per confrontare la spesa, organizzare la casa e gestire meglio le spese quotidiane. Un progetto indipendente ideato da Samuel Zezza.</p>
          <div className="future-hero-actions">
            <a href="/guide">Leggi le guide pratiche <span>↗</span></a>
            <a className="future-secondary" href="/chi-siamo">Scopri il progetto</a>
          </div>
        </div>
      </section>
      <section className="future-purpose">
        <div><div className="future-kicker">IL NOSTRO OBIETTIVO</div><h2>Meno caos.<br/><em>Più controllo.</em></h2></div>
        <div className="future-purpose-copy"><p>Ogni giorno prendiamo piccole decisioni che, messe insieme, pesano: dove conviene fare la spesa, come dividere le attività di casa e come organizzare il budget.</p><p>Samuel nasce per rendere queste attività più semplici, con strumenti chiari e contenuti che indicano fonti e limiti delle informazioni.</p></div>
      </section>
      <footer className="future-footer">
        <div className="future-footer-brand"><b>samuel<span>.</span></b><p>Strumenti concreti per vivere meglio il quotidiano.</p></div>
        <div className="future-footer-links"><a href="/chi-siamo">Chi siamo</a><a href="/guide">Guide e consigli</a><a href="/fonti">Fonti e metodo</a><a href="/privacy">Privacy</a><a href="/termini">Termini</a></div>
      </footer>
    </div>
  </main>;
  if (!pathway) return <main className="social-app hub-app future-app pathway-page">
    <header className="social-topbar future-topbar"><a className="social-brand" href="#home"><span className="brand-symbol">S</span><span>samuel<span className="brand-period">.</span></span></a><a className="pathway-switch" href="/area-utente">Area utente</a><span className="future-top-note">Un progetto per la vita reale</span></header>
    <section className="pathway-choice">
      <div className="future-kicker"><span className="future-live-dot"/> SAMUEL / IL TUO SPAZIO QUOTIDIANO</div>
      <h1>La vita di tutti i giorni,<br/><em>organizzata meglio.</em></h1>
      <p>Spese, casa, università e finanze: gli strumenti giusti per gestire ciò che conta, in un unico posto.</p>
      <div className="pathway-prompt">Scegli il percorso più adatto a te</div>
      <div className="pathway-grid">
        <button className="pathway-card" onClick={() => choosePathway("daily")}><span className="pathway-icon">⌂</span><small>PERCORSO 01</small><b>Vita quotidiana</b><p>Per confrontare la spesa e organizzare tutto quello che serve per gestire casa e impegni.</p><span className="pathway-cta">Entra come ospite <i>↗</i></span></button>
        <button className="pathway-card" onClick={() => choosePathway("student")}><span className="pathway-icon">▤</span><small>PERCORSO 02</small><b>Università</b><p>Per chi studia: coinquilini, spese condivise, strumenti per preparare gli esami e molto altro.</p><span className="pathway-cta">Entra come ospite <i>↗</i></span></button>
      </div>
      <div className="pathway-reassurance">Accesso ospite gratuito per 7 giorni, senza registrazione. Spesa, confronto carrello e organizzazione casa sono subito disponibili. Il catalogo dei quiz si può consultare senza account; per avviare un quiz, usare Finanze o entrare in Casa e coinquilini serve accedere con Google oppure email. Ti spiegheremo il motivo prima di aprire ogni area riservata. Puoi cambiare percorso in qualsiasi momento.</div>
      <nav className="pathway-footer-links" aria-label="Informazioni sul progetto"><a href="/chi-siamo">Chi siamo</a><a href="/guide">Guide pratiche</a><a href="/fonti">Fonti e metodo</a><a href="/privacy">Privacy</a><a href="/termini">Termini</a></nav>
    </section>
  </main>;

  return <main className={"social-app hub-app future-app" + (active !== "Panoramica" ? " future-mode-active" : "")}>
    <header className={"social-topbar future-topbar" + (active !== "Panoramica" ? " future-mode-header" : "")}>
      {active !== "Panoramica" ? <><button type="button" className="samuel-fixed-back samuel-section-back" onClick={goToPreviousSection} aria-label="Torna alla schermata precedente"><span aria-hidden="true">←</span> Indietro</button><a className="pathway-switch" href="/area-utente">Area utente</a></> : <>
        <a className="social-brand" href="#home" onClick={e => { e.preventDefault(); setSectionHistory([]); setActive("Panoramica"); }}><span className="brand-symbol">S</span><span>samuel<span className="brand-period">.</span></span></a>
        <nav className="future-nav" aria-label="Navigazione principale">
          {nav.map(item => <button key={item.key} className={active === item.key ? "current" : ""} onClick={() => navigateSection(item.key)}>{item.label}</button>)}
        </nav>
        <span className="pathway-status" style={{fontSize:11,fontWeight:800,color:"#245b91",background:"#edf4fb",border:"1px solid #d9e5f2",borderRadius:999,padding:"7px 12px",whiteSpace:"nowrap"}}>Percorso {pathway === "student" ? "università" : "vita quotidiana"} attivo</span>{guestExpiresAt && <span className="pathway-status" style={{fontSize:11,fontWeight:800,color:"#245b91",background:"#f4f8fc",border:"1px solid #d9e5f2",borderRadius:999,padding:"7px 12px",whiteSpace:"nowrap"}}>Ospite · {Math.max(1,Math.ceil((guestExpiresAt-Date.now())/86400000))} gg</span>}
        <a className="pathway-switch" href="/area-utente">Area utente</a>
        <button className="pathway-switch" onClick={changePathway}>Cambia percorso</button>
      </>}
    </header>

    {visitedSections.includes("Finanze") && <section hidden={active !== "Finanze"} className="future-content future-mode-content"><FinanceDashboard /></section>}
    {visitedSections.includes("Spesa") && <section hidden={active !== "Spesa"} className="future-content future-mode-content"><SpesaOffers city={city} cityLatitude={cityLatitude} cityLongitude={cityLongitude} onCityChange={changeCity} /></section>}
    {visitedSections.includes("Confronta carrello") && <section hidden={active !== "Confronta carrello"} className="future-content future-mode-content"><CartComparator city={city} cityLatitude={cityLatitude} cityLongitude={cityLongitude} onCityChange={changeCity} /></section>}
    {visitedSections.includes("Casa organizzata") && <section hidden={active !== "Casa organizzata"} className="future-content future-mode-content"><HomeOrganizer /></section>}
    {visitedSections.includes("Casa e coinquilini") && <section hidden={active !== "Casa e coinquilini"} className="future-content future-mode-content"><HouseBudget /></section>}
    {visitedSections.includes("Quiz universitari") && <section hidden={active !== "Quiz universitari"} className="future-content future-mode-content"><QuizUniversitari /></section>}
    {active === "Panoramica" && <div className="future-home" id="home">
        <section className="future-hero">
          <div className="future-hero-copy">
            <div className="future-kicker"><span className="future-live-dot"/> {pathway === "student" ? "IL TUO SPAZIO PER L'UNIVERSITÀ" : "PIÙ CONTROLLO, MENO CONFUSIONE"}</div>
            <h1>{pathway === "student" ? <>Vivere l'università.<br/><em>Con più metodo.</em></> : <>La vita costa.<br/><em>Organizzarla</em> dovrebbe essere semplice.</>}</h1>
            <p>{pathway === "student" ? "Samuel riunisce strumenti per gestire la vita da studente: spese con i coinquilini, confronto della spesa, acquisti e preparazione degli esami." : "Samuel ti aiuta a gestire meglio la vita di ogni giorno: capire dove risparmiare, organizzare i turni di casa, condividere gli impegni e confrontare il costo della spesa."}</p>
            <div className="future-hero-actions"><button onClick={() => navigateSection(pathway === "student" ? "Casa e coinquilini" : "Casa organizzata")}>{pathway === "student" ? "Gestisci i coinquilini" : "Organizza casa"} <span>↗</span></button><button className="future-secondary" onClick={() => navigateSection("Spesa")}>Vai alla spesa</button></div>
            <div className="future-proof"><span>01 /</span> Strumenti pratici, non promesse.</div>
          </div>
          <div className="future-visual" aria-hidden="true"><div className="future-visual-grid"/><div className="future-orb orb-a"/><div className="future-orb orb-b"/><div className="future-glass-card card-main"><small>IL TUO QUOTIDIANO</small><strong>Più chiaro.<br/>Più leggero.</strong><span>Piccole decisioni, ogni giorno.</span><div className="future-bars"><i/><i/><i/><i/><i/><i/><i/></div></div><div className="future-float float-one"><span>↘</span><b>Organizza</b><small>un passo alla volta</small></div><div className="future-float float-two"><span>⌂</span><b>Condividi</b><small>la vita di tutti i giorni</small></div><div className="future-visual-caption">PROGETTATO PER LA VITA REALE <span>✳</span></div></div>
        </section>
        <section className="future-purpose"><div><div className="future-kicker">PERCHÉ ESISTIAMO / LA NOSTRA MISSIONE</div><h2>La vita è già piena.<br/><em>Gestirla dovrebbe essere semplice.</em></h2></div><div className="future-purpose-copy"><p>Ogni giorno prendiamo piccole decisioni che, messe insieme, pesano: dove conviene fare la spesa, come dividere le attività di casa e come organizzare i nostri impegni.</p><p>Samuel nasce per togliere attrito a queste attività. Riuniamo strumenti pratici in un unico posto, con un obiettivo preciso: farti perdere meno tempo, avere più controllo e scegliere con maggiore consapevolezza.</p><span>UN’IDEA SEMPLICE: MENO CAOS, PIÙ CONTROLLO.</span></div></section>
        <section className="future-tools"><div className="future-section-head"><div><div className="future-kicker">IL TUO PUNTO DI PARTENZA</div><h2>{pathway === "student" ? "Il tuo spazio universitario" : "Tutto quello che ti serve, qui."}</h2><p className="future-section-intro">Strumenti concreti, organizzati intorno alle tue esigenze.</p></div><span>ESPLORA SAMUEL / 01—0{tools.length}</span></div><div className="future-tool-grid">{tools.map((tool, i) => <button key={tool.key} className={"future-tool tone-blue" + (i ? "-soft" : "")} onClick={() => navigateSection(tool.key)}><div className="future-tool-top"><span className="future-tool-icon">{tool.icon}</span><small>0{i+1}</small></div><div className="future-tool-copy"><b>{tool.title}</b><span>{tool.subtitle}</span><p>{tool.detail}</p></div><span className="future-tool-arrow">↗</span></button>)}</div></section>
        <section className="future-note"><span className="future-note-mark">“</span><div><div className="future-kicker">LA NOSTRA IDEA</div><h2>Meno tempo a rincorrere le cose.<br/><em>Più tempo per vivere.</em></h2></div><span className="future-note-side">SAMUEL<br/>BUILT FOR EVERYDAY LIFE</span></section>
        <footer className="future-footer"><div className="future-footer-brand"><b>samuel<span>.</span></b><p>Strumenti concreti per vivere meglio il quotidiano.</p></div><div className="future-footer-links"><a href="/chi-siamo">Chi siamo</a><a href="/guide">Guide e consigli</a><a href="/fonti">Fonti e metodo</a><a href="/privacy">Privacy</a><a href="/termini">Termini</a><a href="/security">Sicurezza</a></div><small>© {new Date().getFullYear()} Samuel. Informazioni chiare, scelte consapevoli.</small></footer>
      </div>}
    {lockedSection && <div role="dialog" aria-modal="true" aria-labelledby="samuel-locked-title" onClick={event => { if (event.target === event.currentTarget) setLockedSection(null); }} style={{position:"fixed",inset:0,zIndex:1000,display:"grid",placeItems:"center",padding:18,background:"rgba(12,27,48,.62)",overflowY:"auto"}}>
      <section style={{position:"relative",width:"min(100%,520px)",maxHeight:"92vh",overflowY:"auto",padding:"24px 20px",borderRadius:20,background:"#fff",boxShadow:"0 24px 80px rgba(0,0,0,.25)"}}>
        <button type="button" onClick={() => setLockedSection(null)} aria-label="Chiudi" style={{position:"absolute",top:12,right:14,border:0,background:"transparent",fontSize:25,color:"#52627a",cursor:"pointer"}}>×</button>
        <div style={{fontSize:11,fontWeight:900,letterSpacing:".12em",color:"#5277b8",marginBottom:9}}>AREA PERSONALE</div>
        <h2 id="samuel-locked-title" style={{fontSize:26,lineHeight:1.15,color:"#172744",margin:"0 28px 10px 0"}}>{lockedSection === "Finanze" ? "Per gestire le tue finanze serve un account" : "Per entrare nell’area coinquilini serve un account"}</h2>
        <p style={{fontSize:14,lineHeight:1.65,color:"#596b83",margin:"0 0 16px"}}>{lockedSection === "Finanze" ? "L’account protegge e sincronizza entrate, spese, budget e obiettivi personali. Puoi ritrovare i tuoi dati anche cambiando dispositivo." : "L’account identifica ogni partecipante e protegge spese, ricevute, quote e saldi condivisi con gli altri coinquilini."}</p>
        <div style={{padding:13,marginBottom:17,borderRadius:12,background:"#f2f6fb",color:"#425875",fontSize:12,lineHeight:1.55}}>La modalità ospite resta gratuita per le aree disponibili senza registrazione. Per questa funzione è necessario accedere con Google oppure con email e password.</div>
        <AuthPanel compact onAuthenticated={() => { const destination = lockedSection; setLockedSection(null); if (destination) { setSectionHistory(previous => [...previous, active]); setActive(destination); } }} />
        <button type="button" onClick={() => setLockedSection(null)} style={{display:"block",width:"100%",marginTop:12,padding:12,border:"1px solid #d8e2ee",borderRadius:10,background:"#fff",color:"#31547d",fontWeight:800,cursor:"pointer"}}>Continua come ospite nelle aree gratuite</button>
      </section>
    </div>}
    <nav className="samuel-mobile-bottom-nav" aria-label="Navigazione Samuel">
      {nav.map(item => <button key={item.key} type="button" className={active === item.key ? "current" : ""} onClick={() => item.key === "Panoramica" ? (setSectionHistory([]), setActive("Panoramica")) : navigateSection(item.key)}>
        <span aria-hidden="true">{item.key === "Panoramica" ? "⌂" : item.key === "Spesa" ? "▤" : item.key.includes("Casa") || item.key === "Coinquilini" ? "⌂" : item.key.includes("carrello") ? "▦" : item.key === "Finanze" ? "€" : "✦"}</span>
        <b>{item.label === "Casa organizzata" ? "Casa" : item.label === "Casa e coinquilini" ? "Coinquilini" : item.label}</b>
      </button>)}
    </nav>
  </main>;
}
