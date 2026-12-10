import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Privacy' };
export default function PrivacyPage() {
  return <main className="page-shell"><div className="container security-content">
    <div className="page-head"><div className="section-kicker">INFORMAZIONI</div><h1>Privacy</h1><p>Informazioni sul prototipo Margine.</p></div>
    <div className="security-callout"><b>Elaborazione locale:</b> i file CSV e XML selezionati vengono letti nel browser per la sessione corrente. Il prototipo non li invia a un servizio esterno e non li salva su un database.</div>
    <h2>File e dati importati</h2><p>I dati importati restano nella memoria della pagina aperta. Chiudendo o ricaricando la pagina, l'analisi viene azzerata. Per prudenza, utilizza inizialmente copie anonimizzate o dati di prova e non caricare informazioni personali non necessarie.</p>
    <h2>Servizi esterni</h2><p>Il prototipo non richiede account, credenziali ERP o chiavi API. L'hosting del sito è fornito tramite l'infrastruttura Cloudflare.</p>
    <h2>Stato del progetto</h2><p>Questa è una versione dimostrativa in fase di validazione, non un servizio enterprise già certificato o pronto per la gestione di dati contabili riservati. Prima di un rilascio commerciale saranno pubblicate informazioni complete sul titolare, i contatti, le finalità e i tempi di conservazione.</p>
  </div></main>;
}