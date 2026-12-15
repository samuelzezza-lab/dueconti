"use client";

import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import QRCode from "qrcode";

type Task = { title: string; detail: string; time: string; category: string };
const demoTasks: Task[] = [
  { title: "Esercizi di mobilità", detail: "Segui la sequenza indicata dal medico.", time: "09:00", category: "Esercizi" },
  { title: "Pausa e recupero", detail: "Rispetta le indicazioni ricevute durante la visita.", time: "13:00", category: "Benessere" },
  { title: "Controlla il percorso", detail: "Rivedi le indicazioni e annota eventuali dubbi.", time: "18:00", category: "Promemoria" },
];

export default function Pratica() {
  const [view, setView] = useState<"doctor" | "patient">("doctor");
  const [stage, setStage] = useState<"overview" | "new" | "review" | "share">("overview");
  const [patientName, setPatientName] = useState("Marco Rossi");
  const [patientEmail, setPatientEmail] = useState("marco.rossi@email.demo");
  const [documentName, setDocumentName] = useState("Visita_ortopedica_ginocchio.pdf");
  const [documentReady, setDocumentReady] = useState(false);
  const [reminders, setReminders] = useState(true);
  const [reminderTime, setReminderTime] = useState("09:00");
  const [qr, setQr] = useState("");
  const [completed, setCompleted] = useState<number[]>([]);
  const [toast, setToast] = useState("");
  const [patientTab, setPatientTab] = useState<"today" | "plan" | "documents">("today");
  const [patientLanguage, setPatientLanguage] = useState<"it" | "de" | "en">("it");
  const isGerman = patientLanguage === "de";
  const patientTasks = isGerman ? [
    { title: "Mobilitätsübungen", detail: "Folgen Sie der vom Arzt bestätigten Übungsreihe.", time: "09:00", category: "Übungen" },
    { title: "Pause und Erholung", detail: "Beachten Sie die Hinweise aus Ihrem Termin.", time: "13:00", category: "Wohlbefinden" },
    { title: "Verlauf überprüfen", detail: "Lesen Sie die Hinweise und notieren Sie Ihre Fragen.", time: "18:00", category: "Erinnerung" },
  ] : patientLanguage === "en" ? [
    { title: "Mobility exercises", detail: "Follow the exercise sequence confirmed by your clinician.", time: "09:00", category: "Exercises" },
    { title: "Rest and recovery", detail: "Follow the guidance provided during your appointment.", time: "13:00", category: "Wellbeing" },
    { title: "Review your plan", detail: "Read the instructions and note any questions.", time: "18:00", category: "Reminder" },
  ] : demoTasks;

  const tasks = useMemo(() => demoTasks, []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      setDocumentName(file.name);
      setDocumentReady(true);
    }
  }

  async function createQr() {
    const value = "PRATICA-DEMO-PATIENT-2026";
    setQr(await QRCode.toDataURL(value, { width: 280, margin: 2, color: { dark: "#142b50", light: "#ffffff" } }));
    setStage("share");
  }

  function startNew() {
    setStage("new");
    setQr("");
    setDocumentReady(false);
    setDocumentName("Nessun documento selezionato");
  }

  function toggleTask(index: number) {
    setCompleted(current => current.includes(index) ? current.filter(item => item !== index) : [...current, index]);
  }

  return (
    <main className="pr-shell">
      <header className="pr-topbar">
        <a className="pr-logo" href="#" aria-label="Pratica home"><span className="pr-logo-mark">p.</span><span>pratica</span></a>
        <div className="pr-top-center"><span className="pr-live-dot" /> AMBIENTE DIMOSTRATIVO</div>
        <div className="pr-top-actions"><button className="pr-help" onClick={() => setToast("Questa è un'anteprima con dati dimostrativi.")}>Aiuto</button><span className="pr-avatar">AB</span></div>
      </header>

      <div className="pr-modebar">
        <div className="pr-mode-inner">
          <div className="pr-mode-copy"><b>Anteprima prodotto</b><span>Esplora Pratica dal punto di vista del professionista e del paziente.</span></div>
          <div className="pr-switch" role="group" aria-label="Seleziona anteprima">
            <button className={view === "doctor" ? "active" : ""} onClick={() => setView("doctor")}> <span>✳</span> Professionista</button>
            <button className={view === "patient" ? "active" : ""} onClick={() => setView("patient")}> <span>◉</span> Paziente</button>
          </div>
        </div>
      </div>

      {view === "doctor" ? (
        <div className="pr-dashboard">
          <aside className="pr-sidebar">
            <div className="pr-workspace"><span className="pr-workspace-icon">AB</span><span><b>Studio Bianchi</b><small>Area professionista</small></span><span className="pr-chevron">⌄</span></div>
            <div className="pr-nav-label">WORKSPACE</div>
            <button className={stage === "overview" ? "pr-nav-item selected" : "pr-nav-item"} onClick={() => setStage("overview")}><span>▦</span> Panoramica</button>
            <button className="pr-nav-item" onClick={() => {setStage("overview");setToast("Stai visualizzando le pratiche dimostrative.");}}><span>▤</span> Le mie pratiche <i>8</i></button>
            <button className="pr-nav-item" onClick={() => setToast("La rubrica sarà disponibile nella versione connessa.")}><span>♙</span> Pazienti</button>
            <div className="pr-nav-label pr-nav-label-spaced">GESTIONE</div>
            <button className="pr-nav-item" onClick={() => setToast("Le preferenze di promemoria saranno configurabili per ogni pratica.")}><span>◷</span> Promemoria</button>
            <button className="pr-nav-item" onClick={() => setToast("Le impostazioni dello studio saranno disponibili nella versione completa.")}><span>⚙</span> Impostazioni</button>
            <div className="pr-sidebar-bottom"><div className="pr-support-icon">?</div><span><b>Hai bisogno di aiuto?</b><small>Centro assistenza Pratica</small></span><span className="pr-chevron">↗</span></div>
          </aside>

          <section className="pr-main">
            <div className="pr-breadcrumb">Workspace <span>/</span> {stage === "overview" ? "Panoramica" : stage === "new" ? "Nuova pratica" : stage === "review" ? "Verifica pratica" : "Condivisione"}</div>
            {stage === "overview" ? (
              <>
                <div className="pr-page-heading"><div><div className="pr-eyebrow">MARTEDÌ 15 DICEMBRE 2026</div><h1>Buongiorno, Andrea <span>✳</span></h1><p>Ecco cosa succede nel tuo studio oggi.</p></div><button className="pr-primary" onClick={startNew}><span>＋</span> Nuova pratica</button></div>
                <div className="pr-stats">
                  <div className="pr-stat-card"><span className="pr-stat-icon blue">▤</span><div><small>Pratiche attive</small><strong>24</strong><em>+3 questo mese</em></div><span className="pr-stat-arrow">↗</span></div>
                  <div className="pr-stat-card"><span className="pr-stat-icon violet">◷</span><div><small>Promemoria oggi</small><strong>18</strong><em>Programm ati</em></div><span className="pr-stat-arrow">↗</span></div>
                  <div className="pr-stat-card"><span className="pr-stat-icon green">✓</span><div><small>Aggiornamenti ricevuti</small><strong>12</strong><em>Negli ultimi 7 giorni</em></div><span className="pr-stat-arrow">↗</span></div>
                </div>
                <div className="pr-section-head"><div><h2>Pratiche recenti</h2><p>Segui le attività condivise con i tuoi pazienti.</p></div><button className="pr-text-button" onClick={() => setToast("Questa anteprima mostra un campione di pratiche.")}>Vedi tutte <span>→</span></button></div>
                <div className="pr-table-wrap"><table className="pr-table"><thead><tr><th>PAZIENTE</th><th>PERCORSO</th><th>ULTIMO AGGIORNAMENTO</th><th>STATO</th><th></th></tr></thead><tbody>
                  <tr><td><div className="pr-person"><span className="pr-person-avatar peach">MR</span><span><b>Marco Rossi</b><small>Creato oggi</small></span></div></td><td><b>Visita al ginocchio</b><small>Ortopedia</small></td><td>Oggi, 10:42</td><td><span className="pr-status active">● Attiva</span></td><td><button className="pr-row-more" onClick={() => setView("patient")}>↗</button></td></tr>
                  <tr><td><div className="pr-person"><span className="pr-person-avatar lilac">GB</span><span><b>Giulia Bianchi</b><small>12 dic 2026</small></span></div></td><td><b>Controllo post-visita</b><small>Ortopedia</small></td><td>Ieri, 17:20</td><td><span className="pr-status active">● Attiva</span></td><td><button className="pr-row-more" onClick={() => setToast("Pratica dimostrativa.")}>↗</button></td></tr>
                  <tr><td><div className="pr-person"><span className="pr-person-avatar mint">LC</span><span><b>Luca Conti</b><small>10 dic 2026</small></span></div></td><td><b>Riabilitazione spalla</b><small>Fisioterapia</small></td><td>Oggi, 09:15</td><td><span className="pr-status waiting">● In attesa</span></td><td><button className="pr-row-more" onClick={() => setToast("Pratica dimostrativa.")}>↗</button></td></tr>
                </tbody></table></div>
                <div className="pr-lower-grid"><div className="pr-panel"><div className="pr-panel-head"><div><h3>Attività di oggi</h3><p>Riepilogo del tuo studio</p></div><span className="pr-panel-icon">◷</span></div><div className="pr-activity-row"><span className="pr-activity-dot blue-dot"/><span><b>18 promemoria programmati</b><small>Invio giornaliero ai pazienti</small></span><strong>18</strong></div><div className="pr-activity-row"><span className="pr-activity-dot green-dot"/><span><b>12 aggiornamenti ricevuti</b><small>Attività completate dai pazienti</small></span><strong>12</strong></div><div className="pr-activity-row"><span className="pr-activity-dot amber-dot"/><span><b>3 pratiche da rivedere</b><small>Nuovi messaggi o aggiornamenti</small></span><strong>3</strong></div></div><div className="pr-panel pr-tip"><span className="pr-tip-mark">✳</span><div className="pr-eyebrow">PRATICA, IN SEMPLICITÀ</div><h3>Le indicazioni giuste,<br/>sempre a portata di mano.</h3><p>Condividi un percorso chiaro. Il paziente sa cosa fare e tu puoi seguirne i progressi.</p><button onClick={startNew}>Crea una pratica <span>→</span></button></div></div>
              </>
            ) : stage === "new" ? (
              <>
                <div className="pr-page-heading"><div><div className="pr-eyebrow">NUOVA CONDIVISIONE</div><h1>Crea una pratica</h1><p>Carica il documento e prepara il percorso per il paziente.</p></div><button className="pr-secondary" onClick={() => setStage("overview")}>← Indietro</button></div>
                <div className="pr-create-layout"><div className="pr-form-panel"><div className="pr-step-title"><span>01</span><div><h2>Documento e paziente</h2><p>Seleziona il documento di partenza e inserisci i dati dimostrativi.</p></div></div><label className="pr-upload-box"><input type="file" accept=".pdf,image/*" onChange={chooseFile}/><span className="pr-upload-symbol">↑</span><b>Trascina qui il documento o sfoglia</b><small>PDF, JPG o PNG · Max 15 MB</small></label><div className="pr-file-selected"><span className="pr-file-symbol">▤</span><span><b>{documentName}</b><small>{documentReady ? "File selezionato sul dispositivo" : "Documento demo già associato alla pratica"}</small></span><span className="pr-file-check">✓</span></div><div className="pr-form-divider"/><div className="pr-fields"><label>Nome paziente<input value={patientName} onChange={e => setPatientName(e.target.value)}/></label><label>Email o recapito<input value={patientEmail} onChange={e => setPatientEmail(e.target.value)}/></label></div><label className="pr-language-field">Lingua del paziente<select value={patientLanguage} onChange={e => setPatientLanguage(e.target.value as "it" | "de" | "en")}><option value="it">Italiano</option><option value="de">Tedesco</option><option value="en">Inglese</option></select><small>La lingua scelta verrà usata per mostrare il percorso al paziente. Il testo originale del professionista resta disponibile.</small></label><label className="pr-field-full">Titolo della pratica<input defaultValue="Visita al ginocchio destro"/></label><div className="pr-reminder-settings"><div><b>Promemoria quotidiano</b><small>Invia un riepilogo al paziente una volta al giorno.</small></div><button type="button" className={reminders ? "pr-toggle on" : "pr-toggle"} aria-pressed={reminders} onClick={() => setReminders(value => !value)}><span/></button><label>Orario<select value={reminderTime} onChange={e => setReminderTime(e.target.value)}><option value="08:00">08:00</option><option value="09:00">09:00</option><option value="10:00">10:00</option><option value="18:00">18:00</option><option value="20:00">20:00</option></select></label></div><div className="pr-ai-note"><span>✳</span><p><b>Preparazione assistita e traduzione</b><small>Pratica prepara una bozza e, se necessario, una traduzione nella lingua scelta. Il professionista verifica e approva ogni contenuto prima della condivisione.</small></p></div><div className="pr-privacy-note"><b>Privacy del documento originale</b><p><strong>Attenzione: usa solo dati inventati.</strong> Questa è una demo; non caricare documenti reali, dati sanitari o informazioni personali.</p><p><strong>In questa demo</strong> il file non viene caricato su un server: viene mostrato soltanto il nome selezionato.</p><p><strong>Nel prodotto reale</strong> il documento sarà trattato temporaneamente per l'estrazione; la copia originale verrà cancellata al termine dell'elaborazione, dopo aver verificato l'esito, salvo diversa scelta documentata o obbligo di conservazione. Il percorso approvato resterà disponibile secondo i tempi di conservazione comunicati.</p></div><button className="pr-primary pr-full" onClick={() => setStage("review")}>Continua alla verifica <span>→</span></button></div><aside className="pr-side-note"><div className="pr-side-note-icon">⌁</div><h3>Un documento.<br/>Un percorso più chiaro.</h3><p>Il documento viene elaborato per preparare una scheda semplice da consultare e aggiornare.</p><div className="pr-mini-step"><b>1</b><span>Carica il documento</span></div><div className="pr-mini-step"><b>2</b><span>Verifica le informazioni</span></div><div className="pr-mini-step"><b>3</b><span>Condividi con il paziente</span></div></aside></div>
              </>
            ) : stage === "review" ? (
              <>
                <div className="pr-page-heading"><div><div className="pr-eyebrow">PASSAGGIO 2 DI 3</div><h1>Verifica la pratica</h1><p>Controlla e approva le indicazioni prima di condividerle.</p></div><button className="pr-secondary" onClick={() => setStage("new")}>← Modifica</button></div>
                <div className="pr-review-layout"><div className="pr-form-panel"><div className="pr-review-banner"><span>✳</span><div><b>Bozza pronta per la revisione</b><small>Contenuto dimostrativo: sostituiscilo con le indicazioni reali approvate dal professionista.</small></div></div><h2>Visita al ginocchio destro</h2><p className="pr-review-muted">Paziente: {patientName || "Paziente demo"}</p><div className="pr-review-item"><span>01</span><div><b>Indicazioni del professionista</b><p>Seguire il piano personalizzato consegnato durante la visita. Le istruzioni specifiche devono essere inserite e verificate dal medico.</p></div></div><div className="pr-review-item"><span>02</span><div><b>Esercizi</b><p>Inserire esclusivamente esercizi, modalità e frequenza indicati dal professionista.</p></div></div><div className="pr-review-item"><span>03</span><div><b>Terapia e controllo</b><p>Farmaci, dosaggi e appuntamenti devono corrispondere alla prescrizione e alle indicazioni confermate.</p></div></div><label className="pr-checkline"><input type="checkbox" defaultChecked/> Confermo di aver verificato personalmente tutte le informazioni.</label><button className="pr-primary pr-full" onClick={createQr}>Approva e prepara la condivisione <span>→</span></button></div><aside className="pr-side-note"><div className="pr-side-note-icon">⌕</div><h3>Il controllo resta al professionista.</h3><p>L'AI può aiutare a riordinare il testo, ma non sostituisce la valutazione né l'approvazione clinica.</p></aside></div>
              </>
            ) : (
              <div className="pr-share-page"><div className="pr-success-icon">✓</div><div className="pr-eyebrow">PRATICA APPROVATA · DEMO</div><h1>Pronta per essere condivisa.</h1><p>Il percorso di {patientName} è pronto nell'anteprima. Il QR qui sotto è dimostrativo e non apre ancora una pratica online.</p>{qr && <img className="pr-qr-image" src={qr} alt="QR code dimostrativo"/>}<div className="pr-share-actions"><button className="pr-primary" onClick={() => setView("patient")}>Apri anteprima paziente <span>→</span></button><button className="pr-secondary" onClick={() => setStage("overview")}>Torna alla panoramica</button></div><div className="pr-share-warning">La condivisione reale, l'archivio protetto e l'invio WhatsApp saranno attivati con il backend.</div></div>
            )}
          </section>
        </div>
      ) : (
        <div className="pr-patient-area">
          <div className="pr-patient-head"><div className="pr-patient-brand"><span className="pr-logo-mark">p.</span><b>pratica</b></div><div className="pr-patient-secure"><span>●</span> AREA PERSONALE DEMO</div></div>
          <div className="pr-patient-content">
            <div className="pr-patient-welcome"><div className="pr-eyebrow">{isGerman ? "IHR PERSÖNLICHER PLAN" : patientLanguage === "en" ? "YOUR PERSONAL PLAN" : "IL TUO PERCORSO PERSONALE"}</div><h1>{isGerman ? "Guten Tag, Marco." : patientLanguage === "en" ? "Good morning, Marco." : "Buongiorno, Marco."}</h1><p>{isGerman ? "Hier finden Sie die Hinweise Ihres Arztes, Erinnerungen und den Fortschritt Ihres Plans." : patientLanguage === "en" ? "Here you can find your clinician's instructions, reminders and progress." : "Qui trovi le indicazioni del tuo professionista, i promemoria e i progressi del tuo percorso."}</p></div>
            <div className="pr-patient-language"><label htmlFor="patient-language-preview">Lingua visualizzata</label><select id="patient-language-preview" value={patientLanguage} onChange={e => setPatientLanguage(e.target.value as "it" | "de" | "en")}><option value="it">Italiano</option><option value="de">Deutsch</option><option value="en">English</option></select></div><div className="pr-patient-doctor"><span className="pr-doctor-avatar">AB</span><span><small>IL TUO PROFESSIONISTA</small><b>Dott. Andrea Bianchi</b><small>Ortopedia · Studio Bianchi</small></span><span className="pr-verified">✓ Verificato</span></div>
            <div className="pr-patient-tabs"><button className={patientTab === "today" ? "active" : ""} onClick={() => setPatientTab("today")}>{isGerman ? "Heute" : patientLanguage === "en" ? "Today" : "Oggi"}</button><button className={patientTab === "plan" ? "active" : ""} onClick={() => setPatientTab("plan")}>{isGerman ? "Mein Plan" : patientLanguage === "en" ? "My plan" : "Il mio percorso"}</button><button className={patientTab === "documents" ? "active" : ""} onClick={() => setPatientTab("documents")}>{isGerman ? "Dokumente" : patientLanguage === "en" ? "Documents" : "Documenti"}</button></div>
            {patientTab === "today" ? (
              <>
                {reminders && <div className="pr-reminder-card"><div className="pr-reminder-icon">◷</div><div><small>{isGerman ? "TÄGLICHE ERINNERUNG" : patientLanguage === "en" ? "DAILY REMINDER" : "PROMEMORIA QUOTIDIANO"} · {reminderTime}</small><h2>{isGerman ? "Schritt für Schritt durch Ihren Plan." : patientLanguage === "en" ? "Your plan, one step at a time." : "Il tuo percorso, un passo alla volta."}</h2><p>{isGerman ? "Heute gibt es 3 Aktivitäten. Nehmen Sie sich einen Moment Zeit, um die Hinweise zu lesen." : patientLanguage === "en" ? "You have 3 activities to review today. Take a moment to read your instructions." : "Hai 3 attività da consultare oggi. Prenditi qualche minuto per seguire le indicazioni ricevute."}</p></div><span className="pr-reminder-bell">♧</span></div>}{!reminders && <div className="pr-reminder-card"><div className="pr-reminder-icon">◷</div><div><small>PROMEMORIA NON ATTIVO</small><h2>Puoi consultare il percorso quando vuoi.</h2><p>In questa demo i promemoria sono disattivati per questa pratica.</p></div></div>}
                <div className="pr-patient-section-title"><div><h2>{isGerman ? "Heutige Aufgaben" : patientLanguage === "en" ? "Today's tasks" : "Le attività di oggi"}</h2><p>{completed.length} / {patientTasks.length} {isGerman ? "erledigt" : patientLanguage === "en" ? "completed" : "completate"}</p></div><span className="pr-date-chip">15 DIC</span></div>
                <div className="pr-progress-track"><span style={{width: (completed.length / tasks.length * 100) + "%"}}/></div>
                <div className="pr-task-list">{patientTasks.map((task, index) => <article className={completed.includes(index) ? "pr-task-card done" : "pr-task-card"} key={task.title}><button className="pr-task-check" onClick={() => toggleTask(index)} aria-label={completed.includes(index) ? "Segna come da fare" : "Segna come completata"}>{completed.includes(index) ? "✓" : ""}</button><div className="pr-task-content"><div className="pr-task-meta"><span>{task.category}</span><span>{task.time}</span></div><b>{task.title}</b><p>{task.detail}</p></div><span className="pr-task-arrow">›</span></article>)}</div>
                <div className="pr-patient-note"><span>✳</span><p><b>{isGerman ? "Ein Hinweis für Sie" : patientLanguage === "en" ? "A note for you" : "Un promemoria per te"}</b><small>{isGerman ? "Die Aufgaben und Hinweise wurden von Ihrem Arzt freigegeben. Bei Fragen wenden Sie sich bitte an ihn, bevor Sie Ihren Plan ändern." : patientLanguage === "en" ? "These tasks and instructions were approved by your clinician. If you have questions, contact them before changing your plan." : "Le attività e le relative istruzioni sono quelle approvate dal tuo professionista. Se hai dubbi, contattalo prima di modificare il percorso."}</small></p></div>
              </>
            ) : patientTab === "plan" ? (
              <div className="pr-patient-white-card"><div className="pr-eyebrow">IL TUO PERCORSO</div><h2>Visita al ginocchio destro</h2><p>Un riepilogo delle indicazioni condivise dal Dott. Andrea Bianchi.</p><div className="pr-plan-row"><span>01</span><div><b>Indicazioni personalizzate</b><small>Consulta le istruzioni approvate dal professionista.</small></div></div><div className="pr-plan-row"><span>02</span><div><b>Esercizi assegnati</b><small>Visualizza modalità e frequenza concordate.</small></div></div><div className="pr-plan-row"><span>03</span><div><b>Controllo successivo</b><small>Data e luogo saranno indicati dallo studio.</small></div></div></div>
            ) : (
              <div className="pr-patient-white-card"><div className="pr-eyebrow">I TUOI DOCUMENTI</div><h2>Documenti condivisi</h2><div className="pr-document-row"><span className="pr-document-icon">▤</span><span><b>Visita_ortopedica_ginocchio.pdf</b><small>Condiviso il 15 dicembre 2026 · Documento demo</small></span><span>↗</span></div><p className="pr-doc-note">Nella versione completa i documenti saranno consultabili in modo protetto, secondo le autorizzazioni e le regole di conservazione applicabili.</p></div>
            )}
            <div className="pr-patient-footer"><span>Pratica</span><span>Hai bisogno di aiuto? Contatta il tuo studio.</span></div>
          </div>
          <aside className="pr-patient-side"><div className="pr-side-illustration">✳</div><h3>Le tue indicazioni,<br/>sempre con te.</h3><p>Un unico spazio per ritrovare ciò che il professionista ha condiviso con te.</p><div className="pr-side-security">⌑ I tuoi dati meritano attenzione.<small>Questa anteprima utilizza esclusivamente dati inventati.</small></div></aside>
        </div>
      )}
      {toast && <div className="pr-toast" role="status">{toast}</div>}
      <footer className="pr-footer"><span>© 2026 Pratica</span><span>Anteprima interattiva · Dati dimostrativi · Non usare per decisioni cliniche</span></footer>
    </main>
  );
}
