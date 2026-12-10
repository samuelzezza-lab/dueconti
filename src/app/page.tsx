import Link from "next/link";

const capabilities = [
  { n: "01", title: "Permessi prima dell'esecuzione", body: "Ogni strumento ha un perimetro preciso. Le azioni fuori policy non arrivano al sistema collegato." },
  { n: "02", title: "Approvazioni umane", body: "Invii, modifiche e operazioni sensibili si fermano finché una persona non decide." },
  { n: "03", title: "Registro verificabile", body: "Decisioni, richieste e approvazioni in una timeline leggibile, esportabile e collegata alla policy applicata." },
];

const steps = [
  { n: "01", title: "Collega", body: "Instrada le chiamate agli strumenti attraverso il gateway FARO." },
  { n: "02", title: "Definisci", body: "Scegli cosa consentire, cosa bloccare e cosa sottoporre a una persona." },
  { n: "03", title: "Controlla", body: "Osserva ogni decisione e ricostruisci chi ha autorizzato cosa." },
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-grid" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <div className="eyebrow eyebrow-light"><span className="live-dot" /> CONTROLLO OPERATIVO PER AGENTI AI</div>
            <h1>Lascia agire l’AI.<br /><span>Non alla cieca.</span></h1>
            <p className="hero-lead">FARO mette regole, approvazioni umane e tracciabilità tra i tuoi agenti AI e le azioni che possono compiere.</p>
            <div className="hero-actions">
              <Link className="button button-lime" href="/console">Apri la sandbox <span>↗</span></Link>
              <a className="button button-ghost" href="#come-funziona">Scopri come funziona</a>
            </div>
            <div className="hero-proof"><span className="proof-mark">✓</span> Controlli espliciti. Decisioni spiegabili. Nessuna promessa magica.</div>
          </div>
          <div className="hero-visual" aria-label="Anteprima della console FARO">
            <div className="visual-top"><div className="window-dots"><i/><i/><i/></div><span>FARO / CONTROL ROOM</span><span className="status-pill"><b/> SANDBOX</span></div>
            <div className="visual-content">
              <div className="visual-heading"><div><small>WORKSPACE</small><strong>Acme Studio</strong></div><span className="avatar">AS</span></div>
              <div className="metric-row">
                <div className="metric"><small>AZIONI CONTROLLATE</small><strong>1.284</strong><em>ultimi 30 giorni</em></div>
                <div className="metric"><small>IN ATTESA</small><strong className="metric-amber">07</strong><em>richiedono una persona</em></div>
              </div>
              <div className="activity-title"><strong>Ultime decisioni</strong><span>DEMO LIVE</span></div>
              <div className="activity-item"><span className="activity-icon icon-green">↗</span><div><b>crm.contacts.read</b><small>support-agent · 10:42:18</small></div><span className="decision decision-allow">CONSENTITO</span></div>
              <div className="activity-item"><span className="activity-icon icon-amber">Ⅱ</span><div><b>email.send</b><small>sales-agent · 10:41:52</small></div><span className="decision decision-review">APPROVAZIONE</span></div>
              <div className="activity-item"><span className="activity-icon icon-red">×</span><div><b>database.delete</b><small>ops-agent · 10:39:06</small></div><span className="decision decision-block">BLOCCATO</span></div>
              <div className="visual-foot"><span>POLICY ENGINE</span><span>● ACTIVE IN SANDBOX</span></div>
            </div>
          </div>
        </div>
        <div className="hero-bottom container"><span>UN CONTROLLO, PRIMA DI OGNI AZIONE</span><span>01 / 03</span></div>
      </section>

      <section className="section trust-section">
        <div className="container trust-inner"><p>IL PROBLEMA NON È SOLO COSA L’AI SA FARE.</p><h2>È cosa può fare <span>senza chiedere.</span></h2><div className="trust-copy">Un agente può leggere, inviare, modificare e avviare processi. FARO nasce per rendere ogni capacità esplicita, limitata e verificabile.</div></div>
      </section>

      <section className="section features-section" id="prodotto">
        <div className="container">
          <div className="section-kicker">IL LIVELLO DI CONTROLLO</div>
          <div className="section-heading"><h2>Tre decisioni.<br /><span>Un confine chiaro.</span></h2><p>Una regola viene valutata prima che l'azione raggiunga lo strumento collegato.</p></div>
          <div className="feature-grid">{capabilities.map((item) => <article className="feature-card" key={item.n}><div className="feature-number">{item.n}</div><div className="feature-line" /><h3>{item.title}</h3><p>{item.body}</p></article>)}</div>
          <div className="decision-band"><div><span className="decision-dot dot-allow"/> <b>CONSENTI</b><small>La policy autorizza l'azione.</small></div><div><span className="decision-dot dot-review"/> <b>CHIEDI</b><small>Serve un'approvazione umana.</small></div><div><span className="decision-dot dot-block"/> <b>BLOCCA</b><small>L'azione non viene inoltrata.</small></div></div>
        </div>
      </section>

      <section className="section how-section" id="come-funziona">
        <div className="container how-layout">
          <div><div className="section-kicker">COME FUNZIONA</div><h2>Un passaggio in più.<br /><span>Meno sorprese.</span></h2><p className="how-intro">FARO è progettato come un punto di controllo nel percorso delle chiamate agli strumenti. Non controlla agenti esterni per magia: le azioni devono passare da un'integrazione supportata.</p><Link className="text-link" href="/security">Leggi i limiti e il modello di sicurezza <span>→</span></Link></div>
          <div className="steps">{steps.map((step) => <div className="step" key={step.n}><span>{step.n}</span><div><h3>{step.title}</h3><p>{step.body}</p></div><b>↗</b></div>)}</div>
        </div>
      </section>

      <section className="section audience-section">
        <div className="container audience-card"><div><div className="section-kicker">PROGETTATO PER CHI COSTRUISCE</div><h2>Agenti utili.<br /><span>Con responsabilità.</span></h2><p>Per team software e aziende che vogliono introdurre automazioni AI senza perdere il controllo sulle azioni operative.</p></div><div className="audience-points"><div><b>01</b><span>Team che sviluppano agenti e workflow</span></div><div><b>02</b><span>Aziende che collegano AI a strumenti interni</span></div><div><b>03</b><span>Responsabili che devono approvare e ricostruire le azioni</span></div><Link className="button button-dark" href="/console">Prova il controllo interattivo <span>↗</span></Link></div></div>
      </section>

      <section className="final-cta"><div className="container final-cta-inner"><div className="section-kicker">INIZIA DAL CONTROLLO</div><h2>Prima la regola.<br /><span>Poi l'autonomia.</span></h2><p>Esplora la sandbox: modifica le policy, simula un'azione e verifica la decisione.</p><Link className="button button-lime" href="/console">Entra nella sandbox <span>↗</span></Link><small>Ambiente dimostrativo locale · Nessun agente esterno collegato</small></div></section>
    </>
  );
}
