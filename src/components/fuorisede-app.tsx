"use client";

import { memo, useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";

// Keep the initial bundle lean, avoid rerendering inactive tools, and show a small
// local placeholder instead of a blank screen while a tool's chunk is downloaded.
function ToolLoading() {
  return <div className="samuel-tool-loading" role="status" aria-label="Caricamento strumento" aria-live="polite">
    <span className="samuel-tool-loading-bar" />
    <span className="samuel-tool-loading-card" />
    <span className="samuel-tool-loading-card short" />
  </div>;
}
const SpesaOffers = memo(dynamic(() => import("@/components/spesa-offers"), { loading: () => <ToolLoading /> }));
const CartComparator = memo(dynamic(() => import("@/components/cart-comparator"), { loading: () => <ToolLoading /> }));
const HouseBudget = memo(dynamic(() => import("@/components/house-budget"), { loading: () => <ToolLoading /> }));
const FinanceDashboard = memo(dynamic(() => import("@/components/finance-dashboard"), { loading: () => <ToolLoading /> }));
const HomeOrganizer = memo(dynamic(() => import("@/components/home-organizer"), { loading: () => <ToolLoading /> }));
const QuizUniversitari = memo(dynamic(() => import("@/components/quiz-universitari"), { loading: () => <ToolLoading /> }));
const AuthPanel = memo(dynamic(() => import("@/components/auth-panel"), { loading: () => <ToolLoading /> }));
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
      const params = new URLSearchParams(window.location.search);
      const requestedPathway = params.get("pathway");
      const requestedSection = params.get("section");
      const sectionTargets: Record<string, { pathway: Pathway; key: string; requiresAccount?: boolean }> = {
        "Spesa": { pathway: "daily", key: "Spesa" },
        "Casa organizzata": { pathway: "daily", key: "Casa organizzata" },
        "Confronta carrello": { pathway: "daily", key: "Confronta carrello" },
        "Finanze": { pathway: saved === "student" ? "student" : "daily", key: "Finanze", requiresAccount: true },
        "Quiz universitari": { pathway: "student", key: "Quiz universitari" },
        "Coinquilini": { pathway: "student", key: "Casa e coinquilini", requiresAccount: true },
        "Casa e coinquilini": { pathway: "student", key: "Casa e coinquilini", requiresAccount: true },
      };
      const target = requestedSection ? sectionTargets[requestedSection] : undefined;
      if (target) {
        const currentGuest = signedIn ? null : (guest ?? startGuestSession());
        if (currentGuest) setGuestExpiresAt(currentGuest.expiresAt);
        setPathway(target.pathway);
        try { localStorage.setItem(PATHWAY_KEY, target.pathway); } catch {}
        setVisitedSections(items => items.includes(target.key) ? items : [...items, target.key]);
        if (target.requiresAccount && !signedIn) setLockedSection(target.key);
        else setActive(target.key);
      }
      const savedCity = localStorage.getItem("samuel-city-v1");
      const savedCoordinates = localStorage.getItem("samuel-city-coordinates-v1");
      if (requestedPathway === "daily" || requestedPathway === "student") {
        const newGuest = signedIn ? null : startGuestSession();
        if (newGuest) setGuestExpiresAt(newGuest.expiresAt);
        setPathway(requestedPathway);
        localStorage.setItem(PATHWAY_KEY, requestedPathway);
      } else if ((saved === "daily" || saved === "student") && (guest || signedIn)) setPathway(saved);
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

  const changeCity = useCallback((value: string, coordinates: { latitude: number; longitude: number } | null) => {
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
  }, []);

  const changePathway = () => {
    setPathway(null);
    setActive("Panoramica");
    setSectionHistory([]);
    try { localStorage.removeItem(PATHWAY_KEY); } catch {}
  };

  useEffect(() => {
    if (pathway !== null || !ready) return;
    const sections = document.querySelectorAll<HTMLElement>(
      ".samuel-startup-proof, .samuel-startup-how, .samuel-startup-benefits, .samuel-startup-preview, .samuel-startup-faq, .samuel-startup-final"
    );
    if (!("IntersectionObserver" in window)) {
      sections.forEach(section => section.classList.add("ss-reveal-visible"));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("ss-reveal-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -7% 0px", threshold: 0.08 });
    sections.forEach(section => {
      section.classList.add("ss-reveal");
      observer.observe(section);
    });
    return () => observer.disconnect();
  }, [pathway, ready]);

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

  if (!ready) return <main className="social-app hub-app future-app samuel-app-loading" aria-busy="true">
    <header className="social-topbar future-topbar">
      <span className="social-brand"><span className="brand-symbol">S</span><span>samuel<span className="brand-period">.</span></span></span>
    </header>
    <div className="samuel-app-loading-content" aria-hidden="true">
      <div className="samuel-app-loading-line" />
      <div className="samuel-app-loading-block" />
      <div className="samuel-app-loading-cards"><i /><i /><i /></div>
    </div>
  </main>;
  if (!pathway) return <main className="social-app hub-app future-app samuel-startup-page">
    <header className="samuel-startup-header">
      <a className="samuel-startup-brand" href="#inizio" aria-label="Samuel, home"><span className="samuel-startup-mark">S</span>samuel<span>.</span></a>
      <a className="samuel-startup-account" href="/area-utente">Accedi <span aria-hidden="true">↗</span></a>
    </header>

    <section className="samuel-startup-hero" id="inizio">
      <div className="samuel-startup-hero-copy">
        <div className="samuel-startup-eyebrow"><i/> IL TUO SPAZIO, OGNI GIORNO</div>
        <h1>La vita quotidiana.<br/><em>Più semplice.</em></h1>
        <p>Spesa, casa, finanze e università. Gli strumenti che ti servono, riuniti in un unico spazio chiaro e facile da usare.</p>
        <div className="samuel-startup-actions">
          <button type="button" onClick={() => choosePathway("daily")}>Inizia gratis <span aria-hidden="true">↗</span></button>
          <a href="#come-funziona">Scopri come funziona <span aria-hidden="true">↓</span></a>
        </div>
        <a className="samuel-startup-student-link" href="#inizio" onClick={e => { e.preventDefault(); choosePathway("student"); }}>Stai studiando? Entra nel percorso Università <span aria-hidden="true">↗</span></a>
        <div className="samuel-startup-trust"><span><i>✓</i> Accesso ospite gratuito</span><span><i>✓</i> Nessuna app da installare</span></div>
      </div>
      <div className="samuel-startup-product" aria-label="Anteprima dell'interfaccia Samuel">
        <div className="samuel-startup-product-top"><span><b className="samuel-startup-mini-mark">S</b> samuel.</span><small>LA TUA PANORAMICA</small></div>
        <div className="samuel-startup-product-heading"><div><small>BENTORNATO</small><strong>Da dove vuoi<br/>iniziare?</strong></div><span className="samuel-startup-avatar">S</span></div>
        <div className="samuel-startup-product-grid">
          <div className="samuel-startup-product-tile tile-blue"><span>↗</span><b>Spesa</b><small>Offerte e prezzi</small></div>
          <div className="samuel-startup-product-tile tile-green"><span>⌂</span><b>Casa</b><small>Attività e impegni</small></div>
          <div className="samuel-startup-product-tile tile-sand"><span>€</span><b>Finanze</b><small>Budget e spese</small></div>
          <div className="samuel-startup-product-tile tile-lilac"><span>▤</span><b>Università</b><small>Quiz e ripasso</small></div>
        </div>
        <div className="samuel-startup-product-foot"><span><i/> Tutto in ordine, in un solo posto</span><b>Samuel</b></div>
      </div>
    </section>

    <section className="samuel-startup-proof" aria-label="Cosa rende semplice iniziare">
      <div><b>Gratis per iniziare</b><span>Entra come ospite, senza creare un account.</span></div>
      <div><b>Un solo spazio</b><span>Passa da uno strumento all'altro senza ricominciare.</span></div>
      <div><b>Fatto per tutti i giorni</b><span>Interfacce chiare, anche da smartphone.</span></div>
    </section>

    <section className="samuel-startup-how" id="come-funziona">
      <div className="samuel-startup-section-intro"><span>COME FUNZIONA</span><h2>Parti da ciò che ti serve.</h2><p>Niente configurazioni complicate. Scegli un'esigenza e comincia.</p></div>
      <div className="samuel-startup-steps">
        <article><span className="step-number">01</span><div className="step-icon">⌕</div><h3>Scegli il tuo obiettivo</h3><p>Apri lo strumento che ti serve: dalla spesa alla gestione della casa.</p></article>
        <article><span className="step-number">02</span><div className="step-icon">✳</div><h3>Usalo subito</h3><p>Inserisci poche informazioni e segui un percorso semplice e guidato.</p></article>
        <article><span className="step-number">03</span><div className="step-icon">↗</div><h3>Fai spazio al resto</h3><p>Organizza meglio le attività quotidiane e dedica tempo a ciò che conta.</p></article>
      </div>
    </section>

    <section className="samuel-startup-benefits">
      <div className="samuel-startup-section-intro"><span>UN ECOSISTEMA, NON DIECI APP</span><h2>Le cose importanti,<br/><em>senza il solito caos.</em></h2></div>
      <div className="samuel-startup-benefit-grid">
        <article className="benefit-large"><span>01 / RISPARMIO</span><div className="benefit-symbol">↘</div><h3>La spesa, con più criterio.</h3><p>Cerca offerte, confronta il carrello e tieni d'occhio i prezzi disponibili nella tua zona.</p><b>Scopri lo strumento <i>↗</i></b></article>
        <article><span>02 / CASA</span><div className="benefit-symbol">⌂</div><h3>Una casa più organizzata.</h3><p>Attività, turni e impegni condivisi in un unico posto.</p></article>
        <article><span>03 / CONTROLLO</span><div className="benefit-symbol">€</div><h3>Soldi più sotto controllo.</h3><p>Gestisci budget, spese e obiettivi con maggiore chiarezza.</p></article>
        <article><span>04 / STUDIO</span><div className="benefit-symbol">▤</div><h3>Studia con più metodo.</h3><p>Quiz universitari e strumenti di ripasso organizzati per materia.</p></article>
      </div>
    </section>

    <section className="samuel-startup-preview">
      <div><span>PROGETTATO PER IL TUO SCHERMO</span><h2>Tutto quello che ti serve.<br/><em>Anche quando sei in movimento.</em></h2><p>Samuel è pensato per essere usato al volo, dal telefono o dal computer. Le funzioni restano semplici, le informazioni leggibili.</p><button type="button" onClick={() => choosePathway("daily")}>Prova Samuel gratis <span>↗</span></button></div>
      <div className="samuel-startup-phone" aria-hidden="true"><div className="phone-camera"/><div className="phone-brand">S samuel.</div><small>IL TUO SPAZIO QUOTIDIANO</small><strong>Una cosa alla volta.<br/><em>Fatta meglio.</em></strong><div className="phone-row"><span>↗</span><div><b>Spesa intelligente</b><small>Offerte e carrello</small></div><i>→</i></div><div className="phone-row"><span>⌂</span><div><b>Casa organizzata</b><small>Turni e calendario</small></div><i>→</i></div><div className="phone-row"><span>€</span><div><b>Le tue finanze</b><small>Budget personale</small></div><i>→</i></div><div className="phone-bottom"><i/><i/><i/><i/></div></div>
    </section>

    <section className="samuel-startup-faq">
      <div className="samuel-startup-section-intro"><span>DOMANDE FREQUENTI</span><h2>Prima di iniziare.</h2></div>
      <div className="samuel-startup-faq-list">
        <details><summary>Samuel è gratuito?</summary><p>Puoi iniziare con l'accesso ospite gratuito per 7 giorni. Alcune aree, come Finanze e gestione dei coinquilini, richiedono l'accesso con Google o email.</p></details>
        <details><summary>Devo installare qualcosa?</summary><p>No. Samuel si usa direttamente dal browser, anche da smartphone.</p></details>
        <details><summary>Posso usare Samuel anche se studio?</summary><p>Sì. Il percorso Università raccoglie strumenti per la vita da studente, la gestione delle spese condivise e la preparazione degli esami.</p></details>
        <details><summary>Devo scegliere subito un solo percorso?</summary><p>No. Puoi cambiare percorso in qualsiasi momento e accedere alle aree disponibili per il tuo account.</p></details>
        <details><summary>I dati e le offerte sono sempre aggiornati?</summary><p>Le informazioni dipendono dalle fonti disponibili e dai rispettivi aggiornamenti. Samuel distingue i dati verificati dalle stime e segnala quando una fonte non conferma un'informazione.</p></details>
      </div>
    </section>

    <section className="samuel-startup-final">
      <div><span>IL PRIMO PASSO È SEMPLICE</span><h2>Comincia da quello<br/><em>che ti serve oggi.</em></h2><p>Entra gratis e scegli il tuo spazio.</p></div>
      <button type="button" onClick={() => choosePathway("daily")}>Inizia gratis <span>↗</span></button>
    </section>

    <footer className="samuel-startup-footer"><a className="samuel-startup-brand" href="#inizio"><span className="samuel-startup-mark">S</span>samuel<span>.</span></a><p>Strumenti digitali per la vita reale.</p><nav aria-label="Link utili"><a href="/chi-siamo">Il progetto</a><a href="/guide">Guide</a><a href="/fonti">Fonti e metodo</a><a href="/privacy">Privacy</a><a href="/termini">Termini</a><a href="/area-utente">Area utente</a></nav><small>© {new Date().getFullYear()} Samuel · Progetto indipendente</small></footer>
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
    {visitedSections.includes("Casa organizzata") && <section hidden={active !== "Casa organizzata"} className="future-content future-mode-content"><HomeOrganizer active={active === "Casa organizzata"} /></section>}
    {visitedSections.includes("Casa e coinquilini") && <section hidden={active !== "Casa e coinquilini"} className="future-content future-mode-content"><HouseBudget active={active === "Casa e coinquilini"} /></section>}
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
        <AuthPanel compact onAuthenticated={() => { const destination = lockedSection; setLockedSection(null); if (destination) { setSectionHistory(previous => [...previous, active]); setVisitedSections(items => items.includes(destination) ? items : [...items, destination]); setActive(destination); } }} />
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
