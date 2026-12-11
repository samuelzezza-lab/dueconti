import type { Metadata } from "next";
import ScrollReveal from "@/components/scroll-reveal";

export const metadata: Metadata = {
  title: "La vita quotidiana, finalmente più semplice",
  description: "Spesa, casa, finanze e università: strumenti pratici in un unico spazio. Inizia gratis, anche senza registrazione.",
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <main className="samuel-startup-page">
      <ScrollReveal />
      <header className="samuel-startup-header">
        <a className="samuel-startup-brand" href="#inizio" aria-label="Samuel, home"><span className="samuel-startup-mark">S</span>samuel<span>.</span></a>
        <a className="samuel-startup-account" href="/area-utente">Accedi <span aria-hidden="true">↗</span></a>
      </header>
      <section className="samuel-startup-hero" id="inizio">
        <div className="samuel-startup-hero-copy">
          <div className="samuel-startup-eyebrow"><i/> IL TUO SPAZIO, OGNI GIORNO</div>
          <h1>La vita quotidiana.<br/><em>Più semplice.</em></h1>
          <p>Spesa, casa, finanze e università. Gli strumenti che ti servono, riuniti in un unico spazio chiaro e facile da usare.</p>
          <div className="samuel-startup-actions"><a className="samuel-startup-primary" href="/app?pathway=daily">Apri Samuel <span aria-hidden="true">↗</span></a><a href="#come-funziona">Scopri come funziona <span aria-hidden="true">↓</span></a></div>
          <a className="samuel-startup-student-link" href="/app?pathway=student">Percorso Università <span aria-hidden="true">↗</span></a>
          <div className="samuel-startup-trust"><span><i>✓</i> Accesso ospite gratuito</span><span><i>✓</i> Nessuna app da installare</span></div>
        </div>
        <div className="samuel-startup-product" aria-label="Anteprima dell'interfaccia Samuel">
          <div className="samuel-startup-product-top"><span><b className="samuel-startup-mini-mark">S</b> samuel.</span><small>LA TUA PANORAMICA</small></div>
          <div className="samuel-startup-product-heading"><div><small>BENTORNATO</small><strong>Da dove vuoi<br/>iniziare?</strong></div><span className="samuel-startup-avatar">S</span></div>
          <div className="samuel-startup-product-grid"><a href="/app?pathway=daily&section=Spesa" className="samuel-startup-product-tile tile-blue"><span>↗</span><b>Spesa</b><small>Offerte e prezzi</small></a><a href="/app?pathway=daily&section=Casa%20organizzata" className="samuel-startup-product-tile tile-green"><span>⌂</span><b>Casa</b><small>Attività e impegni</small></a><a href="/app?pathway=daily&section=Finanze" className="samuel-startup-product-tile tile-sand"><span>€</span><b>Finanze</b><small>Budget e spese</small></a><a href="/app?pathway=student&section=Quiz%20universitari" className="samuel-startup-product-tile tile-lilac"><span>▤</span><b>Università</b><small>Quiz e ripasso</small></a></div>
          <div className="samuel-startup-product-foot"><span><i/> Tutto in ordine, in un solo posto</span><b>Samuel</b></div>
        </div>
      </section>
      <section className="samuel-startup-proof" aria-label="I vantaggi di iniziare con Samuel"><div><b>Gratis per iniziare</b><span>Entra come ospite, senza creare un account.</span></div><div><b>Un solo spazio</b><span>Passa da uno strumento all'altro senza ricominciare.</span></div><div><b>Fatto per tutti i giorni</b><span>Interfacce chiare, anche da smartphone.</span></div></section>
      <section className="samuel-startup-how" id="come-funziona"><div className="samuel-startup-section-intro"><span>COME FUNZIONA</span><h2>Parti da ciò che ti serve.</h2><p>Niente configurazioni complicate. Scegli un'esigenza e comincia.</p></div><div className="samuel-startup-steps"><article><span className="step-number">01</span><div className="step-icon">⌕</div><h3>Scegli il tuo obiettivo</h3><p>Apri lo strumento che ti serve: dalla spesa alla gestione della casa.</p></article><article><span className="step-number">02</span><div className="step-icon">✳</div><h3>Usalo subito</h3><p>Inserisci poche informazioni e segui un percorso semplice e guidato.</p></article><article><span className="step-number">03</span><div className="step-icon">↗</div><h3>Fai spazio al resto</h3><p>Organizza meglio le attività quotidiane e dedica tempo a ciò che conta.</p></article></div></section>
      <section className="samuel-startup-benefits">
        <div className="samuel-startup-section-intro"><span>UN ECOSISTEMA, NON DIECI APP</span><h2>Le cose importanti,<br/><em>senza il solito caos.</em></h2></div>
        <div className="samuel-startup-benefit-grid">
          <a className="benefit-large" href="/app?pathway=daily&section=Spesa"><span>01 / RISPARMIO</span><div className="benefit-symbol">↘</div><h3>La spesa, con più criterio.</h3><p>Cerca offerte, confronta il carrello e tieni d'occhio i prezzi disponibili nella tua zona.</p><b>Apri Spesa <i>↗</i></b></a>
          <a href="/app?pathway=daily&section=Casa%20organizzata"><span>02 / CASA</span><div className="benefit-symbol">⌂</div><h3>Una casa più organizzata.</h3><p>Attività, turni e impegni condivisi in un unico posto.</p><b>Apri Casa <i>↗</i></b></a>
          <a href="/app?pathway=daily&section=Finanze"><span>03 / CONTROLLO</span><div className="benefit-symbol">€</div><h3>Soldi più sotto controllo.</h3><p>Gestisci budget, spese e obiettivi con maggiore chiarezza.</p><b>Apri Finanze <i>↗</i></b></a>
          <a href="/app?pathway=student&section=Quiz%20universitari"><span>04 / STUDIO</span><div className="benefit-symbol">▤</div><h3>Studia con più metodo.</h3><p>Quiz universitari e strumenti di ripasso organizzati per materia.</p><b>Apri Università <i>↗</i></b></a>
          <a href="/app?pathway=daily&section=Confronta%20carrello"><span>05 / CONFRONTO</span><div className="benefit-symbol">▦</div><h3>Confronta il carrello.</h3><p>Metti a confronto la tua lista e scopri dove conviene acquistare.</p><b>Apri il confronto <i>↗</i></b></a>
          <a href="/app?pathway=student&section=Coinquilini"><span>06 / CONDIVISIONE</span><div className="benefit-symbol">⌂</div><h3>Gestisci i coinquilini.</h3><p>Spese e attività condivise, con accesso protetto per ogni partecipante.</p><b>Apri Coinquilini <i>↗</i></b></a>
        </div>
      </section>
      <section className="samuel-startup-preview"><div><span>PROGETTATO PER IL TUO SCHERMO</span><h2>Tutto quello che ti serve.<br/><em>Anche quando sei in movimento.</em></h2><p>Samuel è pensato per essere usato al volo, dal telefono o dal computer. Le funzioni restano semplici, le informazioni leggibili.</p></div><div className="samuel-startup-phone" aria-label="Anteprima mobile di Samuel"><div className="phone-camera"/><div className="phone-brand">S samuel.</div><small>IL TUO SPAZIO QUOTIDIANO</small><strong>Una cosa alla volta.<br/><em>Fatta meglio.</em></strong><a className="phone-row" href="/app?pathway=daily&section=Spesa"><span>↗</span><div><b>Spesa intelligente</b><small>Offerte e carrello</small></div><i>→</i></a><a className="phone-row" href="/app?pathway=daily&section=Casa%20organizzata"><span>⌂</span><div><b>Casa organizzata</b><small>Turni e calendario</small></div><i>→</i></a><a className="phone-row" href="/app?pathway=daily&section=Finanze"><span>€</span><div><b>Le tue finanze</b><small>Budget personale</small></div><i>→</i></a><div className="phone-bottom"><i/><i/><i/><i/></div></div></section>
      <section className="samuel-startup-faq"><div className="samuel-startup-section-intro"><span>DOMANDE FREQUENTI</span><h2>Prima di iniziare.</h2></div><div className="samuel-startup-faq-list"><details><summary>Samuel è gratuito?</summary><p>Puoi iniziare con l'accesso ospite gratuito per 7 giorni. Alcune aree, come Finanze e gestione dei coinquilini, richiedono l'accesso con Google o email.</p></details><details><summary>Devo installare qualcosa?</summary><p>No. Samuel si usa direttamente dal browser, anche da smartphone.</p></details><details><summary>Posso usare Samuel anche se studio?</summary><p>Sì. Il percorso Università raccoglie strumenti per la vita da studente, la gestione delle spese condivise e la preparazione degli esami.</p></details><details><summary>Devo scegliere subito un solo percorso?</summary><p>No. Puoi cambiare percorso in qualsiasi momento e accedere alle aree disponibili per il tuo account.</p></details><details><summary>I dati e le offerte sono sempre aggiornati?</summary><p>Le informazioni dipendono dalle fonti disponibili e dai rispettivi aggiornamenti. Samuel distingue i dati verificati dalle stime e segnala quando una fonte non conferma un'informazione.</p></details></div></section>
      <section className="samuel-startup-final"><div><span>IL PRIMO PASSO È SEMPLICE</span><h2>Comincia da quello<br/><em>che ti serve oggi.</em></h2><p>Apri Samuel e scegli lo strumento che ti serve.</p></div><a className="samuel-startup-text-link" href="/app?pathway=daily">Vai agli strumenti <span aria-hidden="true">↗</span></a></section>
      <footer className="samuel-startup-footer"><a className="samuel-startup-brand" href="#inizio"><span className="samuel-startup-mark">S</span>samuel<span>.</span></a><p>Strumenti digitali per la vita reale.</p><nav aria-label="Link utili"><a href="/chi-siamo">Il progetto</a><a href="/guide">Guide</a><a href="/fonti">Fonti e metodo</a><a href="/privacy">Privacy</a><a href="/termini">Termini</a><a href="/area-utente">Area utente</a></nav><small>© {new Date().getFullYear()} Samuel · Progetto indipendente</small></footer>
    </main>
  );
}
