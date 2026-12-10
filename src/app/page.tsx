import Link from 'next/link';

const capabilities = [
  { n: '01', title: 'Riconcilia la spesa', body: 'Unifica fatture e righe d’acquisto provenienti da fornitori e sedi diverse, senza cambiare il gestionale.' },
  { n: '02', title: 'Individua gli scostamenti', body: 'Evidenzia prezzi fuori storico, duplicati e differenze tra sedi. Ogni alert mostra il dato che lo ha generato.' },
  { n: '03', title: 'Prepara le decisioni', body: 'Trasforma le anomalie in una lista verificabile per amministrazione, procurement e direzione finanziaria.' },
];

export default function Home() {
  return <>
    <section className="hero">
      <div className="hero-grid" />
      <div className="container hero-inner">
        <div className="hero-copy">
          <div className="eyebrow eyebrow-light"><span className="live-dot" /> PROCUREMENT & FINANCE INTELLIGENCE</div>
          <h1>La spesa aziendale.<br /><span>Sotto controllo.</span></h1>
          <p className="hero-lead">Una piattaforma per trovare costi fuori linea, fatture duplicate e differenze tra fornitori e sedi. Prima che diventino margine perso.</p>
          <div className="hero-actions">
            <Link className="button button-lime" href="/console">Apri la demo operativa <span>↗</span></Link>
            <a className="button button-ghost" href="#prodotto">Scopri la piattaforma</a>
          </div>
          <div className="hero-proof"><span className="proof-mark">✓</span> Analisi su dati aziendali. Nessun listino esterno da acquistare.</div>
        </div>
        <div className="hero-visual">
          <div className="visual-top"><div className="window-dots"><i/><i/><i/></div><span>MARGINE / SPEND INTELLIGENCE</span><span className="status-pill"><b/> DEMO</span></div>
          <div className="visual-content">
            <div className="visual-heading"><div><small>WORKSPACE DIMOSTRATIVO</small><strong>Gruppo Nord · Acquisti</strong></div><span className="avatar">GN</span></div>
            <div className="metric-row">
              <div className="metric"><small>SPESA ANALIZZATA</small><strong>€ 284.690</strong><em>dataset dimostrativo</em></div>
              <div className="metric"><small>ALERT DA VERIFICARE</small><strong className="metric-amber">12</strong><em>non sono risparmi certificati</em></div>
            </div>
            <div className="activity-title"><strong>Segnali individuati</strong><span>DATI DI ESEMPIO</span></div>
            <div className="activity-item"><span className="activity-icon icon-amber">↗</span><div><b>Imballaggi · +18,4%</b><small>Prezzo unitario sopra lo storico</small></div><span className="decision decision-review">VERIFICA</span></div>
            <div className="activity-item"><span className="activity-icon icon-red">≋</span><div><b>Fattura · possibile duplicato</b><small>Fornitore e numero già presenti</small></div><span className="decision decision-block">ATTENZIONE</span></div>
            <div className="activity-item"><span className="activity-icon icon-green">⌖</span><div><b>3 sedi · prezzo non allineato</b><small>Stessa voce, condizioni diverse</small></div><span className="decision decision-allow">CONFRONTA</span></div>
            <div className="visual-foot"><span>ANALISI LOCALE DEI FILE</span><span>● DEMO NON COLLEGATA</span></div>
          </div>
        </div>
      </div>
      <div className="hero-bottom container"><span>DAL DATO CONTABILE ALL'AZIONE OPERATIVA</span><span>01 / 03</span></div>
    </section>

    <section className="section trust-section">
      <div className="container trust-inner"><p>IL PROBLEMA NON È SOLO QUANTO SPENDI.</p><h2>È quanto spendi <span>senza accorgertene.</span></h2><div className="trust-copy">Le informazioni sono già nelle fatture, nei file esportati e nei sistemi aziendali. Margine le mette in relazione e porta in superficie ciò che merita una verifica.</div></div>
    </section>

    <section className="section features-section" id="prodotto">
      <div className="container">
        <div className="section-kicker">COSA FA LA PIATTAFORMA</div>
        <div className="section-heading"><h2>Non un altro gestionale.<br /><span>Un livello di controllo.</span></h2><p>Si affianca ai processi esistenti: non chiede all'azienda di sostituire ERP, contabilità o fornitori.</p></div>
        <div className="feature-grid">{capabilities.map((item) => <article className="feature-card" key={item.n}><div className="feature-number">{item.n}</div><div className="feature-line" /><h3>{item.title}</h3><p>{item.body}</p></article>)}</div>
        <div className="decision-band"><div><span className="decision-dot dot-allow"/> <b>DATI TRACCIABILI</b><small>Ogni segnale rimanda alla riga sorgente.</small></div><div><span className="decision-dot dot-review"/> <b>SOGLIE CONFIGURABILI</b><small>Le regole si adattano alle categorie aziendali.</small></div><div><span className="decision-dot dot-block"/> <b>NESSUNA PROMESSA FINTA</b><small>Un alert è un'anomalia da verificare, non un risparmio garantito.</small></div></div>
      </div>
    </section>

    <section className="section how-section" id="come-funziona">
      <div className="container how-layout">
        <div><div className="section-kicker">COME SI UTILIZZA</div><h2>Dai file esistenti.<br /><span>A decisioni migliori.</span></h2><p className="how-intro">La prima versione importa file CSV e fatture elettroniche XML FatturaPA. L'elaborazione avviene nel browser: i file non vengono caricati su un servizio esterno.</p><Link className="text-link" href="/console">Apri la demo e prova un'importazione <span>→</span></Link></div>
        <div className="steps">
          <div className="step"><span>01</span><div><h3>Importa</h3><p>Carica esportazioni CSV o XML delle fatture elettroniche. Puoi iniziare senza collegare il gestionale.</p></div><b>↗</b></div>
          <div className="step"><span>02</span><div><h3>Analizza</h3><p>Normalizza fornitori, documenti e righe. Cerca duplicati e scostamenti rispetto allo storico disponibile.</p></div><b>↗</b></div>
          <div className="step"><span>03</span><div><h3>Verifica</h3><p>Esporta gli alert e assegna le verifiche al team acquisti o amministrazione.</p></div><b>↗</b></div>
        </div>
      </div>
    </section>

    <section className="section audience-section">
      <div className="container audience-card"><div><div className="section-kicker">PER ORGANIZZAZIONI CON SPESA COMPLESSA</div><h2>Più sedi.<br /><span>Più controllo.</span></h2><p>Il primo mercato da servire sono gruppi multi-sede, catene e aziende con molti fornitori, dove anche piccole differenze ripetute possono pesare sul margine.</p></div><div className="audience-points"><div><b>01</b><span>Direzione finanziaria e controllo di gestione</span></div><div><b>02</b><span>Uffici acquisti e procurement</span></div><div><b>03</b><span>Amministrazione di gruppi multi-sede</span></div><Link className="button button-dark" href="/console">Esplora la demo operativa <span>↗</span></Link></div></div>
    </section>

    <section className="final-cta"><div className="container final-cta-inner"><div className="section-kicker">UN PRIMO TEST, SENZA COSTI</div><h2>Porta i tuoi dati.<br /><span>Trova cosa verificare.</span></h2><p>La demo include dati di esempio e permette di importare file reali direttamente nel browser.</p><Link className="button button-lime" href="/console">Apri la piattaforma <span>↗</span></Link><small>Prototipo in validazione · Nessun account o collegamento esterno</small></div></section>
  </>;
}