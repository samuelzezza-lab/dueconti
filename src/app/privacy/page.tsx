import type { Metadata } from "next";
import Link from "next/link";
import "../clinic-demo.css";

export const metadata: Metadata = {
  title: "Privacy e sicurezza | Medora",
  description: "Principi di protezione dei dati e requisiti di conformità di Medora.",
};

const requirements = [
  ["01", "Ruoli e responsabilità", "Lo studio sarà normalmente titolare dei trattamenti dei dati dei pazienti per finalità di cura. Medora, quando tratta dati per conto dello studio, dovrà essere designato responsabile ai sensi dell’art. 28 GDPR. I ruoli vanno definiti per ogni finalità."],
  ["02", "Accessi e riservatezza", "Autenticazione robusta, verifica a più fattori ove prevista, ruoli separati per medico e collaboratori, minimo privilegio, revoca degli accessi e registrazione degli eventi di sicurezza."],
  ["03", "Protezione tecnica", "Cifratura in transito e a riposo, isolamento dei dati tra studi, backup protetti, gestione sicura di chiavi e segreti, aggiornamenti, test di sicurezza e procedure di ripristino."],
  ["04", "Documenti e intelligenza artificiale", "Prima di attivare l’AI dovranno essere verificati fornitori, sub-responsabili, localizzazione, trasferimenti extra SEE, conservazione e uso dei dati. Nessun riutilizzo per addestramento o finalità autonome senza una base giuridica e una valutazione specifica."],
  ["05", "Diritti e conservazione", "Informative trasparenti, tempi di conservazione definiti, procedure per le richieste degli interessati, esportazione dei dati e cancellazione quando prevista dalla legge e dagli obblighi di conservazione sanitaria."],
  ["06", "Incidenti e continuità", "Procedura documentata per rilevare, contenere e gestire violazioni, supportare il titolare negli adempimenti GDPR, mantenere log protetti e ripristinare il servizio."]
];

export default function PrivacyPage() {
  return <main className="medora-app"><section className="medora-main">
    <header className="medora-header"><div className="header-breadcrumb"><Link href="/">Medora</Link><i>/</i><b>Privacy e sicurezza</b></div><div className="header-status">Informazioni sul progetto</div></header>
    <div className="medora-content tool-content privacy-page">
      <Link className="back-link" href="/">← Torna a Medora</Link>
      <div className="tool-intro"><span className="eyebrow-small">PROTEZIONE DEI DATI</span><h1>Privacy e sicurezza</h1><p>La protezione dei dati è un requisito fondamentale. Questa pagina descrive i principi e gli adempimenti da completare prima di utilizzare dati personali o sanitari reali.</p></div>
      <div className="privacy-status-banner"><b>Versione di prova — non inserire dati personali o sanitari reali</b><p>Le misure elencate sono requisiti di progettazione, non certificazioni né garanzie che siano già state implementate. Medora non è ancora pronto per trattare dati sanitari reali.</p></div>
      <div className="privacy-cards">{requirements.map(([n, title, description]) => <article className="privacy-card" key={n}><span>{n}</span><h2>{title}</h2><p>{description}</p></article>)}</div>
      <section className="privacy-legal-panel"><h2>Adempimenti prima dell'utilizzo professionale</h2><ul>
        <li>Definire titolare, responsabile e sub-responsabili per ciascun trattamento.</li>
        <li>Predisporre accordo ex art. 28 GDPR, informative, registro dei trattamenti e procedure operative.</li>
        <li>Valutare e documentare i rischi e la necessità di una DPIA prima del trattamento.</li>
        <li>Verificare basi giuridiche, condizioni dell’art. 9 GDPR e disciplina sanitaria applicabile.</li>
        <li>Completare verifiche tecniche indipendenti, test di sicurezza e piano di risposta agli incidenti.</li>
        <li>Verificare requisiti contrattuali, regionali e cloud applicabili a medici convenzionati e strutture pubbliche.</li>
        <li>Verificare separatamente gli eventuali obblighi relativi a MDR/Regolamento dispositivi medici per le funzioni effettivamente offerte.</li>
      </ul><p>La documentazione dovrà essere adattata ai trattamenti effettivi e verificata da un professionista privacy/legale. Questa pagina non sostituisce un’informativa privacy, un parere legale, una DPIA o una certificazione.</p></section>
      <section className="privacy-legal-panel"><h2>Studi privati e strutture pubbliche</h2><p>Per uno studio privato occorre verificare il GDPR, il Codice Privacy, gli obblighi sanitari e i contratti con i fornitori. Per ASL e altre pubbliche amministrazioni si aggiungono la classificazione dei dati e dei servizi, i requisiti ACN per il servizio cloud effettivamente fornito, gli obblighi di gara e le specifiche dell’ente. La sola scelta di un hosting qualificato non dimostra automaticamente che l’intero servizio Medora sia qualificato.</p></section>
      <section className="privacy-sources"><b>Fonti istituzionali</b><a href="https://www.garanteprivacy.it/" target="_blank" rel="noreferrer">Garante per la protezione dei dati personali ↗</a><a href="https://eur-lex.europa.eu/eli/reg/2016/679/oj?locale=it" target="_blank" rel="noreferrer">Regolamento (UE) 2016/679 — GDPR ↗</a><a href="https://cloud.italia.it/qualificazione-servizi-cloud/" target="_blank" rel="noreferrer">Cloud Italia — qualificazione dei servizi cloud per la PA ↗</a></section>
    </div>
    <footer className="medora-footer">Medora <span>Strumenti semplici per il lavoro sanitario</span></footer>
  </section></main>;
}
