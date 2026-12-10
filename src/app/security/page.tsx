import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Dati, sicurezza e limiti' };
export default function SecurityPage() {
  return <main className="page-shell"><div className="container security-content">
    <div className="page-head"><div className="section-kicker">TRASPARENZA TECNICA</div><h1>Dati e sicurezza</h1><p>Questa versione è un prototipo di importazione e analisi locale. Distinguiamo ciò che è disponibile oggi da ciò che richiederà un rilascio aziendale.</p></div>
    <div className="security-callout"><b>Stato attuale:</b> CSV e XML FatturaPA vengono letti ed elaborati nel browser. I file non vengono inviati a un backend e non vengono conservati dalla piattaforma.</div>
    <h2>Perimetro attuale</h2><p>Il prototipo importa righe di fattura, raggruppa i documenti e applica regole deterministiche per evidenziare possibili duplicati e prezzi unitari fuori dallo storico contenuto nei file caricati. Non si collega a ERP, SDI, banche o sistemi contabili.</p>
    <h2>Come vengono calcolati gli alert</h2><p>Un possibile duplicato viene segnalato quando fornitore e numero documento ricorrono in documenti distinti. Uno scostamento viene evidenziato quando il prezzo unitario supera di oltre il 15% il riferimento mediano delle altre righe con descrizione normalizzata simile. La qualità del risultato dipende dalla completezza e dalla comparabilità dei dati caricati.</p>
    <h2>Limiti importanti</h2><p>Un alert non dimostra un errore, una frode o un risparmio conseguibile. Differenze di quantità, unità di misura, qualità, condizioni contrattuali, trasporto e periodo possono spiegare prezzi diversi. Ogni segnale richiede verifica umana.</p>
    <h2>Prima di un utilizzo in produzione</h2><p>Saranno necessari autenticazione aziendale, separazione dei workspace, autorizzazioni per ruolo, cifratura, audit log, backup, politiche di conservazione e cancellazione, test di sicurezza e un accordo sul trattamento dei dati. Nessuna di queste funzioni viene dichiarata disponibile nel prototipo attuale.</p>
  </div></main>;
}