"use client";

import { useState } from "react";
import "./landing.css";

type SectorId = "salute" | "poste" | "finanza" | "pa" | "casa";

const sectors: Array<{
  id: SectorId;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  examples: string[];
  icon: "health" | "box" | "bank" | "city" | "home";
}> = [
  {
    id: "salute",
    number: "01",
    title: "Sanità",
    subtitle: "Visite, esami, appuntamenti",
    description: "Meno tempo a controllare agende e disponibilità. Un unico punto per seguire le tue prenotazioni sanitarie.",
    examples: ["Ricerca di date anticipate", "Gestione degli appuntamenti", "Promemoria e preparazione"],
    icon: "health",
  },
  {
    id: "poste",
    number: "02",
    title: "Poste e spedizioni",
    subtitle: "Sportelli, ritiri, consegne",
    description: "Organizza le operazioni postali e tieni sotto controllo appuntamenti, ritiri e consegne.",
    examples: ["Appuntamenti allo sportello", "Ritiri e riconsegne", "Aggiornamenti sulle spedizioni"],
    icon: "box",
  },
  {
    id: "finanza",
    number: "03",
    title: "Banche e assicurazioni",
    subtitle: "Pratiche, consulenze, scadenze",
    description: "Segui le pratiche e prepara gli incontri senza rincorrere ogni volta portali e comunicazioni.",
    examples: ["Appuntamenti con consulenti", "Stato delle pratiche", "Scadenze e documenti"],
    icon: "bank",
  },
  {
    id: "pa",
    number: "04",
    title: "Pubblica amministrazione",
    subtitle: "Comune, documenti, servizi",
    description: "Rendi più semplici le procedure con gli enti pubblici, un passaggio alla volta.",
    examples: ["Prenotazioni agli sportelli", "Promemoria delle scadenze", "Documenti da preparare"],
    icon: "city",
  },
  {
    id: "casa",
    number: "05",
    title: "Casa e connettività",
    subtitle: "Utenze, tecnici, assistenza",
    description: "Gestisci richieste di assistenza, interventi tecnici e attività legate ai servizi di casa.",
    examples: ["Interventi e appuntamenti", "Richieste di assistenza", "Rinnovi e scadenze"],
    icon: "home",
  },
];

const scenarios: Record<SectorId, { label: string; request: string; result: string; detail: string }> = {
  salute: {
    label: "Sanità",
    request: "«Ho già una visita prenotata. Se si libera un posto prima, cerca di anticiparla rispettando le mie preferenze.»",
    result: "Una richiesta, seguita nel tempo",
    detail: "L'obiettivo è monitorare le alternative compatibili e gestire la sostituzione senza perdere l'appuntamento esistente.",
  },
  poste: {
    label: "Poste",
    request: "«Mi serve uno sportello questa settimana. Trovami una fascia oraria comoda vicino a casa.»",
    result: "Meno controlli manuali",
    detail: "L'obiettivo è individuare una disponibilità e accompagnare la prenotazione attraverso i canali consentiti.",
  },
  finanza: {
    label: "Banche",
    request: "«Devo parlare con un consulente. Organizza l'appuntamento e ricordami i documenti necessari.»",
    result: "Pratica più ordinata",
    detail: "L'obiettivo è coordinare appuntamento, documenti e aggiornamenti senza accedere o disporre del denaro dell'utente.",
  },
  pa: {
    label: "Pubblica amministrazione",
    request: "«Devo rinnovare un documento. Aiutami a capire i passaggi e a trovare un appuntamento.»",
    result: "Passaggi chiari",
    detail: "L'obiettivo è preparare la procedura, individuare il canale corretto e tenere sotto controllo le scadenze.",
  },
  casa: {
    label: "Casa",
    request: "«Ho un guasto alla connessione. Segui la richiesta e aiutami a fissare l'intervento tecnico.»",
    result: "Assistenza seguita",
    detail: "L'obiettivo è seguire la richiesta, coordinare l'intervento e conservare gli aggiornamenti in un solo posto.",
  },
};

function Icon({ name, size = 22 }: { name: "health" | "box" | "bank" | "city" | "home" | "arrow" | "spark" | "check" | "clock" | "shield" | "menu" | "close" | "external"; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  switch (name) {
    case "health": return <svg {...common}><path d="M3 12h4l2.2-6 4.1 12 2.2-6H21" /><path d="M20 5.5a4.2 4.2 0 0 0-6-0.1L12 7.3l-2-1.9a4.2 4.2 0 0 0-6 5.9l8 8 8-8a4.1 4.1 0 0 0 0-5.8Z" opacity=".35" /></svg>;
    case "box": return <svg {...common}><path d="m3 7 9-4 9 4-9 4-9-4Z" /><path d="M3 7v10l9 4 9-4V7M12 11v10M7.5 5l9 4" /></svg>;
    case "bank": return <svg {...common}><path d="m3 9 9-6 9 6H3Z" /><path d="M5 10v8m4-8v8m6-8v8m4-8v8M3 21h18M2 18h20" /></svg>;
    case "city": return <svg {...common}><path d="M4 21V5l8-2v18M12 9h8v12M2 21h20M7 8h2m-2 4h2m-2 4h2m7-1h2m-2 4h2" /></svg>;
    case "home": return <svg {...common}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z" /><path d="M2 10 12 2l10 8" /></svg>;
    case "arrow": return <svg {...common}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
    case "spark": return <svg {...common}><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></svg>;
    case "check": return <svg {...common}><path d="m5 12 4 4L19 6" /></svg>;
    case "clock": return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
    case "shield": return <svg {...common}><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></svg>;
    case "menu": return <svg {...common}><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
    case "close": return <svg {...common}><path d="m6 6 12 12M18 6 6 18" /></svg>;
    case "external": return <svg {...common}><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" /></svg>;
  }
}

export default function Home() {
  const [activeScenario, setActiveScenario] = useState<SectorId>("salute");
  const [menuOpen, setMenuOpen] = useState(false);
  const scenario = scenarios[activeScenario];

  return (
    <main className="sv-site">
      <header className="sv-header">
        <a className="sv-brand" href="#inizio" aria-label="Svolta, homepage">
          <span className="sv-brand-mark"><span /><span /><span /></span>
          <span>svolta<span className="sv-brand-period">.</span></span>
        </a>
        <button className="sv-menu-toggle" aria-label={menuOpen ? "Chiudi menu" : "Apri menu"} onClick={() => setMenuOpen(!menuOpen)}>
          <Icon name={menuOpen ? "close" : "menu"} size={21} />
        </button>
        <nav className={menuOpen ? "sv-nav is-open" : "sv-nav"} aria-label="Navigazione principale">
          <a href="#settori" onClick={() => setMenuOpen(false)}>I settori</a>
          <a href="#funzionamento" onClick={() => setMenuOpen(false)}>Come funziona</a>
          <a href="#visione" onClick={() => setMenuOpen(false)}>La visione</a>
          <a className="sv-nav-cta" href="#settori" onClick={() => setMenuOpen(false)}>Esplora il progetto <Icon name="arrow" size={16} /></a>
        </nav>
      </header>

      <section className="sv-hero" id="inizio">
        <div className="sv-hero-glow sv-glow-one" />
        <div className="sv-hero-glow sv-glow-two" />
        <div className="sv-hero-inner">
          <div className="sv-hero-copy">
            <div className="sv-kicker"><span className="sv-kicker-dot" /> UN NUOVO MODO DI GESTIRE LE COSE DI OGNI GIORNO</div>
            <h1>Le cose da fare.<br /><span>Finalmente,</span><br />senza rincorrerle.</h1>
            <p className="sv-hero-lead">Sanità, poste, banche, servizi pubblici e casa. Un solo posto per semplificare le operazioni che oggi ti rubano tempo.</p>
            <div className="sv-hero-actions">
              <a className="sv-button sv-button-primary" href="#settori">Scopri cosa stiamo costruendo <Icon name="arrow" size={18} /></a>
              <a className="sv-button sv-button-quiet" href="#funzionamento">Come funzionerà</a>
            </div>
            <div className="sv-hero-proof">
              <span><Icon name="shield" size={15} /> Le tue autorizzazioni, sempre al centro</span>
              <i />
              <span><Icon name="clock" size={15} /> Pensato per lavorare 24/7</span>
            </div>
          </div>

          <div className="sv-hero-visual" aria-label="Anteprima concettuale della piattaforma">
            <div className="sv-orbit sv-orbit-a" />
            <div className="sv-orbit sv-orbit-b" />
            <div className="sv-product-window">
              <div className="sv-window-top">
                <div className="sv-window-brand"><span className="sv-mini-mark"><span /><span /><span /></span> spazio personale</div>
                <span className="sv-window-avatar">S</span>
              </div>
              <div className="sv-window-content">
                <div className="sv-window-greeting">IL TUO TEMPO, PRIMA DI TUTTO</div>
                <h3>Di cosa vuoi<br />occuparti oggi?</h3>
                <div className="sv-task-card">
                  <div className="sv-task-card-top"><span className="sv-task-icon"><Icon name="health" size={18} /></span><span className="sv-task-tag">ESEMPIO DI ATTIVITÀ</span><span className="sv-task-menu">···</span></div>
                  <strong>Anticipare una visita</strong>
                  <p>Verificare alternative compatibili con le tue preferenze.</p>
                  <div className="sv-task-progress"><span /></div>
                  <div className="sv-task-foot"><span><i /> Progetto in sviluppo</span><small>Anteprima</small></div>
                </div>
                <div className="sv-window-bottom">
                  <div><span className="sv-mini-icon"><Icon name="box" size={15} /></span><span><b>Poste</b><small>Organizza un ritiro</small></span></div>
                  <div><span className="sv-mini-icon"><Icon name="bank" size={15} /></span><span><b>Banca</b><small>Segui una pratica</small></span></div>
                  <div><span className="sv-mini-icon"><Icon name="city" size={15} /></span><span><b>Servizi</b><small>Gestisci una scadenza</small></span></div>
                </div>
              </div>
            </div>
            <div className="sv-float-note sv-note-top"><span className="sv-note-check"><Icon name="check" size={14} /></span><span><b>Un unico punto di controllo</b><small>Per le attività quotidiane</small></span></div>
            <div className="sv-float-note sv-note-bottom"><span className="sv-note-spark"><Icon name="spark" size={16} /></span><span><b>Tu definisci l'obiettivo</b><small>Il servizio segue i passaggi</small></span></div>
          </div>
        </div>
        <div className="sv-hero-bottom"><span>UN'UNICA ESPERIENZA</span><div /><span>CINQUE AMBITI DELLA VITA REALE</span><div /><span>UN PROGETTO, IN COSTRUZIONE</span></div>
      </section>

      <section className="sv-sector-section" id="settori">
        <div className="sv-section-heading">
          <div><span className="sv-eyebrow">DOVE VOGLIAMO SEMPLIFICARE</span><h2>La vita non è divisa<br />in cinque applicazioni.</h2></div>
          <p>Le attività importanti si distribuiscono tra portali, sportelli e servizi diversi. Svolta nasce per riunirle in un'esperienza più semplice.</p>
        </div>
        <div className="sv-sector-grid">
          {sectors.map((sector) => (
            <button key={sector.id} className={activeScenario === sector.id ? "sv-sector-card is-active" : "sv-sector-card"} onClick={() => setActiveScenario(sector.id)} aria-pressed={activeScenario === sector.id}>
              <div className="sv-sector-card-top"><span className="sv-sector-number">{sector.number} / 05</span><span className="sv-sector-icon"><Icon name={sector.icon} size={23} /></span></div>
              <h3>{sector.title}</h3>
              <span className="sv-sector-subtitle">{sector.subtitle}</span>
              <p>{sector.description}</p>
              <span className="sv-sector-link">Esplora l'ambito <Icon name="arrow" size={15} /></span>
            </button>
          ))}
        </div>
      </section>

      <section className="sv-demo-section" id="funzionamento">
        <div className="sv-demo-layout">
          <div className="sv-demo-intro">
            <span className="sv-eyebrow sv-eyebrow-light">DALL'OBIETTIVO AL RISULTATO</span>
            <h2>Non un'altra chat.<br /><span>Un'attività seguita.</span></h2>
            <p>L'idea è semplice: spieghi cosa devi ottenere, definisci i limiti e il servizio si occupa di seguire i passaggi consentiti, tenendoti aggiornato.</p>
            <div className="sv-demo-tabs" role="tablist" aria-label="Scegli un esempio">
              {sectors.map((sector) => <button key={sector.id} className={activeScenario === sector.id ? "is-active" : ""} onClick={() => setActiveScenario(sector.id)} role="tab" aria-selected={activeScenario === sector.id}>{sector.title}</button>)}
            </div>
          </div>
          <div className="sv-demo-card">
            <div className="sv-demo-card-head"><span className="sv-demo-live"><i /> ESEMPIO DI UTILIZZO</span><span className="sv-demo-sector">{scenario.label}</span></div>
            <div className="sv-demo-quote">{scenario.request}</div>
            <div className="sv-demo-divider" />
            <div className="sv-demo-result"><span className="sv-result-icon"><Icon name="spark" size={20} /></span><div><small>IL RISULTATO CHE VOGLIAMO RENDERE POSSIBILE</small><h3>{scenario.result}</h3><p>{scenario.detail}</p></div></div>
            <div className="sv-demo-disclaimer">Esempio concettuale: le automazioni non sono ancora attive. Ogni operazione dipenderà dalle integrazioni e dalle autorizzazioni disponibili.</div>
          </div>
        </div>
      </section>

      <section className="sv-principles" id="visione">
        <div className="sv-section-heading sv-principles-heading">
          <div><span className="sv-eyebrow">PROGETTATO INTORNO ALLE PERSONE</span><h2>La tecnologia deve<br />togliere passaggi.</h2></div>
          <p>Non vogliamo aggiungere un altro portale da controllare. Vogliamo rendere più lineare ciò che oggi è frammentato.</p>
        </div>
        <div className="sv-principle-grid">
          <article><span className="sv-principle-icon"><Icon name="clock" size={22} /></span><h3>Lavora anche quando non ci sei</h3><p>La piattaforma è progettata per seguire le attività nel tempo, senza richiedere che tu tenga aperto il computer.</p></article>
          <article><span className="sv-principle-icon"><Icon name="shield" size={22} /></span><h3>Tu mantieni il controllo</h3><p>Permessi, limiti e conferme devono essere chiari. Nessuna operazione sensibile senza l'autorizzazione prevista.</p></article>
          <article><span className="sv-principle-icon"><Icon name="spark" size={22} /></span><h3>Un'esperienza, più servizi</h3><p>Un punto di riferimento semplice, con strumenti specifici per ciascun settore e senza confondere le procedure.</p></article>
        </div>
      </section>

      <section className="sv-steps-section">
        <div className="sv-steps-heading"><span className="sv-eyebrow sv-eyebrow-light">IL PERCORSO</span><h2>Dal problema<br />a un passo in meno.</h2><p>Stiamo costruendo il prodotto con un approccio concreto: prima procedure affidabili, poi nuovi servizi.</p></div>
        <div className="sv-steps-list">
          <div className="sv-step"><span>01</span><div><h3>Indichi cosa ti serve</h3><p>Descrivi l'attività e il risultato che vuoi ottenere.</p></div><Icon name="arrow" size={18} /></div>
          <div className="sv-step"><span>02</span><div><h3>Definisci preferenze e permessi</h3><p>Decidi cosa può fare il servizio e quando deve chiederti conferma.</p></div><Icon name="arrow" size={18} /></div>
          <div className="sv-step"><span>03</span><div><h3>Segui tutto da un solo posto</h3><p>Ricevi aggiornamenti chiari e verifica l'esito delle attività.</p></div><Icon name="check" size={18} /></div>
        </div>
      </section>

      <section className="sv-final-cta">
        <div className="sv-cta-mark"><span /><span /><span /></div>
        <span className="sv-eyebrow">UN PROGETTO IN COSTRUZIONE</span>
        <h2>Meno tempo a inseguire.<br /><span>Più tempo per te.</span></h2>
        <p>Stiamo progettando un modo più semplice per gestire le attività di ogni giorno. Un settore alla volta, con i piedi per terra.</p>
        <a className="sv-button sv-button-primary" href="#inizio">Torna all'inizio <Icon name="arrow" size={18} /></a>
      </section>

      <footer className="sv-footer">
        <a className="sv-brand sv-footer-brand" href="#inizio"><span className="sv-brand-mark"><span /><span /><span /></span><span>svolta<span className="sv-brand-period">.</span></span></a>
        <p>Un modo più semplice di gestire le cose di ogni giorno.</p>
        <div className="sv-footer-links"><a href="#settori">Settori</a><a href="#funzionamento">Come funziona</a><a href="#visione">La visione</a></div>
        <small>© {new Date().getFullYear()} Svolta. Progetto in fase di sviluppo.</small>
      </footer>
    </main>
  );
}
