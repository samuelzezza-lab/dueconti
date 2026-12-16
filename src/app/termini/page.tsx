import type { Metadata } from "next";
import Link from "next/link";
import "../clinic-demo.css";

export const metadata: Metadata = {
  title: "Condizioni della demo | Medora",
  description: "Condizioni e limiti della versione dimostrativa di Medora.",
  robots: { index: false, follow: false },
};

const sections = [
  {
    title: "1. Versione dimostrativa",
    text: "Medora è un progetto in sviluppo. La versione attuale serve esclusivamente a presentare l'interfaccia e raccogliere osservazioni. Non è un servizio sanitario, un gestionale clinico o un servizio professionale attivo.",
  },
  {
    title: "2. Non inserire dati reali",
    text: "Non caricare né digitare nomi, recapiti, referti, prescrizioni, immagini, diagnosi o altre informazioni personali o sanitarie di pazienti. Per le dimostrazioni usa esclusivamente dati inventati e documenti di prova.",
  },
  {
    title: "3. Funzioni non ancora attive",
    text: "L'elaborazione AI, la traduzione effettiva, il controllo automatico delle pratiche, la condivisione QR, l'agenda, gli account e le integrazioni esterne non sono attivi in questa versione. La selezione di un file nel browser non equivale al suo caricamento o alla sua analisi.",
  },
  {
    title: "4. Nessuna decisione clinica automatica",
    text: "Medora non formula diagnosi, non prescrive trattamenti, non sostituisce il giudizio del professionista e non certifica la completezza clinica, amministrativa o legale di documenti e pratiche.",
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
          <div className="header-breadcrumb"><Link href="/">Medora</Link><i>/</i><b>Condizioni della demo</b></div>
          <div className="header-status">Informazioni sul progetto</div>
        </header>
        <div className="medora-content tool-content privacy-page">
          <Link className="back-link" href="/">← Torna a Medora</Link>
          <div className="tool-intro">
            <span className="eyebrow-small">CONDIZIONI DI UTILIZZO</span>
            <h1>Condizioni della demo</h1>
            <p>Queste informazioni descrivono i limiti della versione dimostrativa disponibile oggi. Non costituiscono ancora le condizioni commerciali di un servizio Medora attivo.</p>
          </div>
          <div className="privacy-status-banner">
            <b>Solo dimostrazione — non usare dati reali</b>
            <p>Le funzioni non sono abilitate per l'uso professionale e non devono essere utilizzate per gestire pazienti, appuntamenti o documentazione sanitaria reale.</p>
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
        <footer className="medora-footer">Medora <span>Strumenti semplici per il lavoro sanitario</span></footer>
      </section>
    </main>
  );
}
