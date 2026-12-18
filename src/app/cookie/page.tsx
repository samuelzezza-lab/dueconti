import type { Metadata } from "next";
import Link from "next/link";
import "./../legal.css";

export const metadata: Metadata = {
  title: "Cookie e archiviazione tecnica | WorkPilot AI",
  description: "Informazioni preliminari sull'archiviazione tecnica utilizzata dalla versione di prova di WorkPilot AI.",
  robots: { index: false, follow: false },
};

export default function CookiePage() {
  return <main className="wp-legal-shell">
    <header className="wp-legal-header">
      <Link href="/" className="wp-legal-brand"><span className="wp-legal-mark">WP</span> WORKPILOT AI</Link>
      <nav className="wp-legal-nav" aria-label="Informazioni legali">
        <Link href="/privacy">Privacy</Link>
        <Link href="/termini">Condizioni</Link>
        <Link href="/cookie" aria-current="page">Cookie</Link>
        <Link href="/">Home</Link>
      </nav>
    </header>
    <article className="wp-legal-main">
      <span className="wp-legal-kicker">ARCHIVIAZIONE TECNICA DEL BROWSER</span>
      <h1>Cookie e archiviazione tecnica</h1>
      <p className="wp-legal-lead">Questa pagina descrive in modo preliminare alcune forme di archiviazione tecnica usate dalla versione di prova. Non è ancora una cookie policy completa: l'inventario finale deve essere verificato sul dominio e sull'ambiente effettivamente pubblicati.</p>
      <div className="wp-legal-alert"><b>La versione di prova usa archiviazione tecnica per ricordare preferenze e mantenere l'accesso.</b><p>Non sono richiesti cookie pubblicitari per usare le funzioni principali, ma l'eventuale presenza di cookie o risorse di terze parti deve essere verificata con un audit del sito pubblicato.</p></div>
      <section className="wp-legal-section"><h2>1. Preferenza di settore</h2><p>La scelta del settore e della professione viene salvata nel local storage del browser con la chiave tecnica <code>work-assistant-profile</code>, per ripristinare la schermata selezionata al successivo accesso. Puoi cancellare i dati del sito dalle impostazioni del browser; la preferenza verrà richiesta di nuovo.</p></section>
      <section className="wp-legal-section"><h2>2. Autenticazione</h2><p>Il modulo di autenticazione utilizza Supabase Auth e può memorizzare nel browser i dati tecnici necessari a mantenere la sessione. Senza questa archiviazione alcune funzioni dell'account non possono operare correttamente. Non condividere il dispositivo o la sessione con persone non autorizzate.</p></section>
      <section className="wp-legal-section"><h2>3. Inviti e sicurezza</h2><p>Durante l'accettazione di un invito può essere utilizzata una memoria temporanea di sessione per conservare il token fino al completamento del flusso. I componenti di hosting e protezione possono inoltre trattare dati tecnici di connessione e sicurezza secondo le rispettive configurazioni e informative.</p></section>
      <section className="wp-legal-section"><h2>4. Strumenti di analisi e marketing</h2><p>Nel repository non è configurato intenzionalmente un sistema di profilazione pubblicitaria. Questo non sostituisce una verifica delle richieste di rete, dei cookie effettivi e delle integrazioni attive sul dominio pubblico. Prima del lancio deve essere eseguito un audit tecnico completo e, se vengono aggiunti strumenti non essenziali, deve essere valutata la necessità di un sistema di consenso.</p></section>
      <section className="wp-legal-section"><h2>5. Gestione delle preferenze</h2><p>Puoi cancellare cookie e dati locali dalle impostazioni del browser. La cancellazione può disconnettere l'account e rimuovere la preferenza di settore. Non usare la cancellazione del browser come sostituto delle procedure per esercitare i diritti sui dati conservati nei sistemi applicativi.</p></section>
      <p className="wp-legal-note">Aggiornamento: 18 dicembre 2026. Per le informazioni sul trattamento dei dati consulta la <Link href="/privacy">pagina Privacy e sicurezza</Link>.</p>
    </article>
    <footer className="wp-legal-footer"><Link href="/">WorkPilot AI</Link><Link href="/privacy">Privacy</Link><Link href="/termini">Condizioni</Link></footer>
  </main>;
}
