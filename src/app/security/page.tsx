import type { Metadata } from "next";
export const metadata: Metadata = { title: "Sicurezza, architettura e limiti" };
export default function SecurityPage() {
  return <main className="page-shell"><div className="container security-content">
    <div className="page-head"><div className="section-kicker">TRASPARENZA TECNICA</div><h1>Sicurezza e limiti del prodotto</h1><p>FARO è in fase di sviluppo. Questa pagina distingue ciò che il prodotto intende fare da ciò che è già disponibile oggi.</p></div>
    <div className="security-callout"><b>Stato attuale:</b> la console pubblica è una sandbox locale dimostrativa. Le policy e gli eventi sono salvati nel browser dell'utente. Non è attualmente collegata a strumenti esterni e non intercetta né blocca agenti in produzione.</div>
    <h2>Il principio di enforcement</h2><p>Un livello di controllo può impedire un'azione soltanto quando la richiesta passa attraverso un punto di esecuzione che FARO governa. Per questo il prodotto sarà costruito attorno a un gateway e ad adapter espliciti. Un agente che accede direttamente a un servizio senza passare dal gateway non è controllato da FARO.</p>
    <h2>Decisioni fail-closed</h2><p>Il comportamento previsto per il gateway è prudenziale: una richiesta non riconosciuta o non valutabile non deve essere inoltrata automaticamente. Le azioni sensibili possono richiedere un'approvazione umana; quelle vietate devono essere rifiutate prima di raggiungere il sistema di destinazione.</p>
    <h2>Isolamento e dati</h2><p>Prima di un rilascio multi-utente saranno necessari autenticazione, separazione rigorosa dei workspace, gestione sicura delle credenziali, cifratura, politiche di conservazione, esportazione e cancellazione dei registri. La sandbox attuale non raccoglie credenziali né invia i dati dimostrativi a un backend.</p>
    <h2>Registro delle azioni</h2><p>Il disegno del prodotto prevede eventi associati a identità dell'agente, strumento richiesto, decisione, motivazione, versione della policy e approvatore quando presente. La dimostratione attuale esporta soltanto gli eventi creati localmente nel browser.</p>
    <h2>Uso previsto</h2><p>FARO non sostituisce la sicurezza dei sistemi collegati, i controlli di accesso nativi, la revisione del codice o la supervisione umana. È pensato come un ulteriore livello di autorizzazione e tracciabilità, da integrare e verificare nel contesto operativo reale.</p>
  </div></main>;
}
