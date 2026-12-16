import type { Metadata } from "next";
import Link from "next/link";
import "../clinic-demo.css";

export const metadata: Metadata = {
  title: "Condizioni di utilizzo | Sanità360",
  description: "Condizioni e limiti della versione di prova di Sanità360.",
  robots: { index: false, follow: false },
};

const sections = [
  {
    title: "1. Versione dimostrativa",
    text: "Sanità360 è un progetto in sviluppo. L'account e l'agenda sono disponibili in una fase di prova per dati generici; non costituiscono un gestionale clinico né un servizio sanitario autorizzato per dati di pazienti.",
  },
  {
    title: "2. Non inserire dati reali",
    text: "Non caricare né digitare nomi, recapiti, referti, prescrizioni, immagini, diagnosi o altre informazioni personali o sanitarie di pazienti. Per le dimostrazioni usa esclusivamente dati inventati e documenti di prova.",
  },
  {
    title: "3. Funzioni non ancora attive",
    text: "L'account email/password e l'agenda persistente consentono prove con dati generici. Non inserire nomi, recapiti o informazioni sanitarie di pazienti. L'elaborazione AI, la traduzione automatica, il controllo documentale, il caricamento sicuro, la scansione antivirus, la creazione e consegna QR end-to-end e le integrazioni con calendari esterni non sono ancora attivi. La selezione di un file nel browser non equivale al suo caricamento o alla sua analisi.",
  },
  {
    title: "4. Nessuna decisione clinica automatica",
    text: "Sanità360 non formula diagnosi, non prescrive trattamenti, non sostituisce il giudizio del professionista e non certifica la completezza clinica, amministrativa o legale di documenti e pratiche.",
  },
  {
    title: "5. Uso corretto",
    text: "Non tentare di accedere a sistemi, dati o funzioni non disponibili; non sottoporre il sito a test di intrusione senza autorizzazione; non usare la demo per attività illecite o per trattare dati di terzi.",
  },
  {
    title: "6. Attivazione futura",
    text: "Prima di un eventuale servizio commerciale saranno pubblicate condizioni complete con identità e contatti del gestore, descrizione delle funzioni effettive, prezzi, assistenza, responsabilità, durata, recesso e modalità di gestione dei dati.",
  },
];

export default function TermsPage() {
  return (
    <main className="medora-app">
      <section className="medora-main">
        <header className="medora-header">
          <div className="header-breadcrumb"><Link href="/">Sanità360</Link><i>/</i><b>Condizioni della demo</b></div>
          <div className="header-status">Informazioni sul progetto</div>
        </header>
        <div className="medora-content tool-content privacy-page">
          <Link className="back-link" href="/">← Torna a Sanità360</Link>
          <div className="tool-intro">
            <span className="eyebrow-small">CONDIZIONI DI UTILIZZO</span>
            <h1>Condizioni della demo</h1>
            <p>Queste informazioni descrivono i limiti della versione dimostrativa disponibile oggi. Non costituiscono ancora le condizioni commerciali di un servizio Sanità360 attivo.</p>
          </div>
          <div className="privacy-status-banner">
            <b>Account e agenda in prova — non usare dati di pazienti</b>
            <p>Account e agenda possono essere provati solo con dati generici e senza riferimenti a pazienti. Non usare il sito per gestire attività cliniche o documentazione sanitaria reale.</p>
          </div>
          <div className="privacy-cards">
            {sections.map((section) => <article className="privacy-card" key={section.title}><h2>{section.title}</h2><p>{section.text}</p></article>)}
          </div>
          <section className="privacy-legal-panel">
            <h2>Prima dell'attivazione commerciale</h2>
            <p>Il servizio non sarà presentato come disponibile per dati sanitari reali finché non saranno completati gli aspetti tecnici, contrattuali, privacy e di sicurezza pertinenti. Le condizioni definitive saranno verificate e integrate con i dati identificativi e i contatti del soggetto che offrirà il servizio.</p>
            <p>Per le informazioni sullo stato delle misure di protezione consulta la pagina <Link href="/privacy">Privacy e sicurezza</Link>.</p>
          </section>
        </div>
        <footer className="medora-footer">Sanità360 <span>Strumenti semplici per il lavoro sanitario</span></footer>
      </section>
    </main>
  );
}
