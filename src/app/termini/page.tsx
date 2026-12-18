import type { Metadata } from "next";
import Link from "next/link";
import "./../legal.css";

export const metadata: Metadata = {
  title: "Condizioni di utilizzo | WorkPilot AI",
  description: "Condizioni e limiti della versione di prova di WorkPilot AI.",
  robots: { index: false, follow: false },
};

const rules = [
  { title: "1. Versione di prova", text: "WorkPilot AI è un progetto in sviluppo con strumenti destinati a più settori professionali. L'interfaccia e le funzioni possono cambiare, essere limitate o non essere disponibili in alcuni ambienti. La disponibilità di un modulo non equivale a un servizio commerciale o a una certificazione." },
  { title: "2. Dati da non inserire", text: "Non inserire dati personali reali, dati sanitari, referti, prescrizioni, dati bancari, documenti d'identità, informazioni riservate di clienti o dati di terzi. Usa esclusivamente dati sintetici e documenti creati per i test." },
  { title: "3. AI e contenuti generati", text: "Le funzioni AI non devono essere considerate attive o approvate per uso professionale finché il provider, i costi, le condizioni contrattuali e le verifiche privacy non sono completati. Quando disponibili, i risultati sono bozze da controllare e non sostituiscono il giudizio di professionisti abilitati." },
  { title: "4. Limiti settoriali", text: "WorkPilot AI non fornisce diagnosi, prescrizioni, consulenza legale o finanziaria personalizzata, certificazioni, verifiche ufficiali o garanzie di conformità. Non usare il servizio per prendere decisioni cliniche, fiscali, legali, di sicurezza o altre decisioni ad alto impatto senza una verifica professionale indipendente." },
  { title: "5. Account e spazi di lavoro", text: "Gli utenti devono proteggere le credenziali, assegnare accessi solo a persone autorizzate e verificare lo spazio di lavoro attivo. La selezione di un settore nell'interfaccia non crea automaticamente una separazione tecnica dei dati tra settori." },
  { title: "6. Disponibilità e responsabilità", text: "La versione di prova è fornita senza garanzia di continuità, disponibilità, accuratezza o idoneità a uno scopo specifico. Non sono ancora definiti livelli di servizio, assistenza commerciale, prezzi, durata, recesso o condizioni di abbonamento." },
  { title: "7. Uso corretto", text: "Non tentare accessi non autorizzati, non caricare dati di terzi senza titolo, non effettuare test di intrusione senza autorizzazione e non usare la piattaforma per attività illecite o per aggirare i controlli di sicurezza." },
];

export default function TermsPage() {
  return <main className="wp-legal-shell">
    <header className="wp-legal-header">
      <Link href="/" className="wp-legal-brand"><span className="wp-legal-mark">WP</span> WORKPILOT AI</Link>
      <nav className="wp-legal-nav" aria-label="Informazioni legali">
        <Link href="/privacy">Privacy</Link>
        <Link href="/termini" aria-current="page">Condizioni</Link>
        <Link href="/cookie">Cookie</Link>
        <Link href="/">Home</Link>
      </nav>
    </header>
    <article className="wp-legal-main">
      <span className="wp-legal-kicker">CONDIZIONI DI UTILIZZO</span>
      <h1>Condizioni della versione di prova</h1>
      <p className="wp-legal-lead">Queste condizioni descrivono i limiti della versione di prova di WorkPilot AI. Non costituiscono ancora condizioni commerciali definitive, un'offerta di abbonamento o un accordo sul trattamento dei dati.</p>
      <div className="wp-legal-alert"><b>Non usare WorkPilot AI con dati personali reali o informazioni riservate.</b><p>Per le prove usa solo dati inventati. In particolare, non inserire dati di pazienti, clienti reali, dipendenti, documenti sanitari, informazioni finanziarie o credenziali.</p></div>
      <div className="wp-legal-grid">{rules.map(rule=><section className="wp-legal-card" key={rule.title}><h2>{rule.title}</h2><p>{rule.text}</p></section>)}</div>
      <section className="wp-legal-section"><h2>Attivazione commerciale futura</h2><p>Prima di offrire un abbonamento saranno pubblicati i dati identificativi del gestore, i recapiti, la descrizione precisa dei moduli inclusi, i prezzi, la fatturazione, l'assistenza, i livelli di servizio, le responsabilità, la durata, il recesso e le condizioni per la gestione e l'esportazione dei dati. Nessun prezzo o impegno commerciale è definito da questa pagina.</p><p>Per lo stato privacy e sicurezza consulta la <Link href="/privacy">pagina Privacy e sicurezza</Link>. Per l'uso dei dati tecnici del browser consulta la <Link href="/cookie">pagina Cookie e archiviazione tecnica</Link>.</p></section>
      <p className="wp-legal-note">Aggiornamento: 18 dicembre 2026. Queste condizioni sono provvisorie e devono essere verificate e completate prima del rilascio commerciale.</p>
    </article>
    <footer className="wp-legal-footer"><Link href="/">WorkPilot AI</Link><Link href="/privacy">Privacy</Link><Link href="/cookie">Cookie</Link></footer>
  </main>;
}
