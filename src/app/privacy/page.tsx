import type { Metadata } from "next";
import Link from "next/link";
import "./../legal.css";

export const metadata: Metadata = {
  title: "Privacy e sicurezza | Sanità360",
  description: "Stato dei trattamenti, limiti e misure di sicurezza della versione di prova di Sanità360.",
  robots: { index: false, follow: false },
};

const cards = [
  { title: "Account e accessi", text: "L'account può trattare indirizzo email, identificativo tecnico, sessione di autenticazione, organizzazioni a cui l'utente appartiene, ruolo e inviti. Le credenziali non devono essere condivise." },
  { title: "Spazi di lavoro", text: "Le funzioni organizzative possono trattare nome dello spazio, attività, contatti, appuntamenti, documenti, pratiche e informazioni inserite dall'utente. Le categorie effettive dipendono dai moduli abilitati e dalla configurazione dell'ambiente." },
  { title: "Preferenze del browser", text: "La professione selezionata può essere memorizzata localmente nel browser per ripristinare l'interfaccia. Non è una separazione di sicurezza tra settori." },
  { title: "Sicurezza e assistenza", text: "Possono essere trattati identificativi tecnici, eventi di audit, log di sicurezza e informazioni necessarie a prevenire abusi, risolvere errori e proteggere il servizio. I log non devono contenere contenuti documentali o credenziali." },
];

export default function PrivacyPage() {
  return <main className="wp-legal-shell">
    <header className="wp-legal-header">
      <Link href="/" className="wp-legal-brand"><span className="wp-legal-mark">S</span> SANITÀ360</Link>
      <nav className="wp-legal-nav" aria-label="Informazioni legali">
        <Link href="/privacy" aria-current="page">Privacy</Link>
        <Link href="/termini">Condizioni</Link>
        <Link href="/cookie">Cookie</Link>
        <Link href="/">Home</Link>
      </nav>
    </header>
    <article className="wp-legal-main">
      <span className="wp-legal-kicker">TRASPARENZA E PROTEZIONE DEI DATI</span>
      <h1>Privacy e sicurezza</h1>
      <p className="wp-legal-lead">Sanità360 è una piattaforma in fase di prova destinata a professionisti e organizzazioni sanitarie. Questa pagina descrive i limiti attuali del progetto: non è ancora un'informativa completa ai sensi degli articoli 13 e 14 GDPR e non sostituisce la documentazione del titolare del trattamento.</p>
      <div className="wp-legal-alert"><b>Versione di prova: non inserire dati personali reali o dati riservati.</b><p>Usa esclusivamente account, nomi, documenti e testi inventati. Non caricare referti, prescrizioni, dati di pazienti, documenti d'identità, dati bancari o informazioni riservate di clienti. La disponibilità di un campo o di un pulsante non significa che il relativo trattamento sia stato autorizzato.</p></div>
      <section className="wp-legal-section"><h2>1. Stato delle funzioni AI</h2><p>Le richieste AI sono protette da un blocco server-side che richiede un'approvazione esplicita del trattamento e la configurazione di un provider con controlli di costo. Il repository non preseleziona un provider. La configurazione effettiva dell'ambiente di produzione deve essere verificata prima di dichiarare attiva qualsiasi elaborazione. Il flusso QR paziente è stato ritirato dall'MVP. La consegna prevista è manuale tramite PDF revisionato e approvato dal professionista; anche questo percorso richiede test e approvazione prima di qualsiasi uso reale.</p></section>
      <section className="wp-legal-section"><h2>2. Quali dati possono essere trattati</h2><div className="wp-legal-grid">{cards.map(card=><article className="wp-legal-card" key={card.title}><h2>{card.title}</h2><p>{card.text}</p></article>)}</div><p>Non è ancora pubblicato un inventario definitivo di tutti i dati e di tutti i fornitori per ogni modulo e settore. Prima dell'attivazione commerciale occorre completare la mappatura dei flussi, delle finalità, dei destinatari, delle basi giuridiche e dei tempi di conservazione.</p></section>
      <section className="wp-legal-section"><h2>3. Separazione tra organizzazioni e settori</h2><p>I dati sono principalmente separati per organizzazione. La scelta di un settore nell'interfaccia non crea da sola una barriera tecnica tra settori: fino al completamento dei controlli server-side dedicati, non riutilizzare lo stesso spazio di lavoro per attività diverse e non inserirvi dati di settori differenti.</p></section>
      <section className="wp-legal-section"><h2>4. Fornitori, hosting e trasferimenti</h2><p>Il progetto utilizza componenti cloud e servizi esterni per autenticazione, database, hosting e, quando approvati, elaborazione. La regione di un database non dimostra da sola la conformità dell'intero servizio. Devono essere verificati contratti, ruoli privacy, sub-responsabili, localizzazione di contenuti e log, trasferimenti extra SEE, retention e cancellazione per ogni fornitore effettivo.</p></section>
      <section className="wp-legal-section"><h2>5. Titolare, contatti e diritti</h2><p>L'identità e i recapiti del soggetto che offrirà Sanità360, l'eventuale responsabile della protezione dei dati (DPO), le basi giuridiche, i tempi di conservazione, i destinatari e le modalità per esercitare i diritti devono ancora essere completati e pubblicati. Non inviare richieste contenenti dati personali tramite questa pagina. Prima del lancio, queste informazioni dovranno essere inserite e verificate dal titolare e dal consulente privacy.</p></section>
      <section className="wp-legal-section"><h2>6. Requisiti per sanità e pubblica amministrazione</h2><p>Le funzioni sanitarie non sono autorizzate per dati reali di pazienti. Per strutture sanitarie e pubbliche amministrazioni occorrono valutazioni specifiche su GDPR, art. 9, DPIA, accordi ex art. 28, sicurezza, requisiti ACN e procurement applicabili, oltre alla valutazione MDR/AI Act in base alla destinazione d'uso effettiva. Nessuna autorizzazione ASL o ospedaliera è implicita nella disponibilità del software.</p></section>
      <section className="wp-legal-section"><h2>7. Prima dell'uso reale</h2><ul><li>Completare l'identificazione del titolare e i contatti privacy.</li><li>Approvare informative, DPA, registro trattamenti e screening/DPIA.</li><li>Verificare tutti i fornitori, i trasferimenti, la retention e la cancellazione.</li><li>Completare test di sicurezza, backup e ripristino, accessi e audit.</li><li>Verificare ogni modulo e ambiente prima di attivare dati personali reali.</li></ul></section>
      <p className="wp-legal-note">Aggiornamento: 19 dicembre 2026. Questa pagina è una comunicazione sullo stato del progetto, non una certificazione, un parere legale o un'informativa privacy completa.</p>
    </article>
    <footer className="wp-legal-footer"><Link href="/">Sanità360</Link><Link href="/termini">Condizioni</Link><Link href="/cookie">Cookie</Link></footer>
  </main>;
}
