"use client";

import { useState, type ChangeEvent } from "react";
import QRCode from "qrcode";

type Task = { title: string; detail: string; done: boolean };

const initialTasks: Task[] = [
  { title: "Esercizio di mobilità", detail: "Segui le istruzioni concordate durante la visita.", done: false },
  { title: "Controllo quotidiano", detail: "Completa l'attività secondo le indicazioni ricevute.", done: false },
];

export default function Pratica() {
  const [view, setView] = useState<"professional" | "patient">("professional");
  const [role, setRole] = useState("Medico");
  const [language, setLanguage] = useState("Italiano");
  const [patientName, setPatientName] = useState("Marco");
  const [file, setFile] = useState<File | null>(null);
  const [step, setStep] = useState<"upload" | "review" | "qr">("upload");
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [newTask, setNewTask] = useState("");
  const [qr, setQr] = useState("");
  const [busy, setBusy] = useState(false);

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null);
    setStep("upload");
    setQr("");
  }

  function analyzeDocument() {
    if (!file) return;
    setBusy(true);
    // Anteprima UI: l'analisi AI reale richiede il backend e non viene simulata come completata.
    window.setTimeout(() => {
      setTasks([
        { title: "Indicazione principale", detail: "Verifica e sostituisci questo testo con quello estratto dal documento.", done: false },
        { title: "Attività da svolgere", detail: "Aggiungi qui le istruzioni approvate dal professionista.", done: false },
      ]);
      setBusy(false);
      setStep("review");
    }, 450);
  }

  function updateTask(index: number, patch: Partial<Task>) {
    setTasks(current => current.map((task, i) => i === index ? { ...task, ...patch } : task));
  }

  function addTask() {
    if (!newTask.trim()) return;
    setTasks(current => [...current, { title: newTask.trim(), detail: "Aggiungi le istruzioni per questa attività.", done: false }]);
    setNewTask("");
  }

  async function approveAndCreateQr() {
    const data = `PRATICA-DEMO-${Date.now()}`;
    setQr(await QRCode.toDataURL(data, { width: 260, margin: 2, color: { dark: "#17243a", light: "#ffffff" } }));
    setStep("qr");
  }

  function newVisit() {
    setFile(null);
    setQr("");
    setTasks(initialTasks);
    setStep("upload");
    setView("professional");
  }

  const completed = tasks.filter(task => task.done).length;

  return (
    <main className="pr-app">
      <header className="pr-header">
        <a className="pr-brand" href="#" aria-label="Pratica"><span>p.</span> pratica</a>
        <div className="pr-view-switch" aria-label="Anteprima">
          <button className={view === "professional" ? "selected" : ""} onClick={() => setView("professional")}>Professionista</button>
          <button className={view === "patient" ? "selected" : ""} onClick={() => setView("patient")}>Paziente</button>
        </div>
        <span className="pr-demo-label">ANTEPRIMA</span>
      </header>

      {view === "professional" ? (
        <section className="pr-professional">
          <div className="pr-intro">
            <span className="pr-kicker">PRATICA · CONDIVISIONE SEMPLICE</span>
            <h1>Un foglio entra.<br /><span>Un percorso è pronto.</span></h1>
            <p>Carica il documento. Pratica prepara le attività da far vedere al paziente.</p>
          </div>

          <div className="pr-work-card">
            {step === "upload" ? (
              <>
                <div className="pr-card-title"><span className="pr-step-number">1</span><div><h2>Carica il documento</h2><p>Scatta una foto al foglio o scegli un file.</p></div></div>
                <div className="pr-upload-options">
                  <label className="pr-upload-choice"><input type="file" accept="image/*" capture="environment" onChange={chooseFile} /><span className="pr-choice-icon">⌁</span><b>Scatta una foto</b><small>Usa la fotocamera</small></label>
                  <label className="pr-upload-choice"><input type="file" accept=".pdf,image/*" onChange={chooseFile} /><span className="pr-choice-icon">↑</span><b>Scegli un file</b><small>PDF o immagine</small></label>
                </div>
                {file && <div className="pr-selected-file"><span>▤</span><div><b>{file.name}</b><small>Documento selezionato</small></div><button onClick={() => setFile(null)} aria-label="Rimuovi documento">×</button></div>}
                <div className="pr-simple-fields">
                  <label>Chi sta creando la pratica?
                    <select value={role} onChange={e => setRole(e.target.value)}><option>Medico</option><option>Infermiere</option><option>Fisioterapista</option></select>
                  </label>
                  <label>Lingua del paziente
                    <select value={language} onChange={e => setLanguage(e.target.value)}><option>Italiano</option><option>Tedesco</option><option>Inglese</option><option>Francese</option><option>Arabo</option><option>Rumeno</option></select>
                  </label>
                  <label>Nome paziente <input value={patientName} onChange={e => setPatientName(e.target.value)} placeholder="Nome del paziente" /></label>
                </div>
                <button className="pr-main-button" disabled={!file || busy} onClick={analyzeDocument}>{busy ? "Preparazione…" : "Prepara le attività"} <span>→</span></button>
                <p className="pr-privacy">Anteprima dimostrativa: non caricare documenti reali o dati sanitari. Il file resta sul dispositivo.</p>
              </>
            ) : step === "review" ? (
              <>
                <div className="pr-card-title"><span className="pr-step-number">2</span><div><h2>Controlla le attività</h2><p>Verifica e correggi tutto prima di condividerlo.</p></div></div>
                <div className="pr-document-chip">▤ {file?.name}</div>
                <div className="pr-ai-explainer"><span>✳</span><p><b>Bozza da verificare</b><small>Questa anteprima non esegue ancora l'analisi AI. I contenuti qui sotto sono esempi modificabili.</small></p></div>
                {tasks.map((task, index) => <div className="pr-edit-task" key={index}><label>Attività {index + 1}<input value={task.title} onChange={e => updateTask(index, { title: e.target.value })} /></label><label>Istruzioni<textarea value={task.detail} onChange={e => updateTask(index, { detail: e.target.value })} rows={2} /></label><button className="pr-remove-task" onClick={() => setTasks(current => current.filter((_, i) => i !== index))}>Rimuovi</button></div>)}
                <div className="pr-add-task"><input value={newTask} onChange={e => setNewTask(e.target.value)} onKeyDown={e => e.key === "Enter" && addTask()} placeholder="Aggiungi un'attività" /><button onClick={addTask}>Aggiungi</button></div>
                <div className="pr-review-actions"><button className="pr-back-button" onClick={() => setStep("upload")}>Indietro</button><button className="pr-main-button" disabled={tasks.length === 0 || tasks.some(t => !t.title.trim())} onClick={approveAndCreateQr}>Conferma e crea QR <span>→</span></button></div>
                <p className="pr-privacy">Conferma solo indicazioni che hai verificato personalmente.</p>
              </>
            ) : (
              <div className="pr-qr-result">
                <span className="pr-step-number">3</span>
                <h2>Mostra questo QR al paziente</h2>
                <p>Il paziente lo inquadra per aprire il proprio percorso.</p>
                {qr && <img src={qr} alt="QR code dimostrativo" />}
                <b>{patientName || "Paziente"} · {role}</b>
                <div className="pr-qr-actions"><button className="pr-main-button" onClick={() => setView("patient")}>Vedi lato paziente <span>→</span></button><button className="pr-back-button" onClick={newVisit}>Nuova visita</button></div>
                <p className="pr-privacy">QR dimostrativo: non apre ancora una pagina online e non deve essere usato con pazienti reali.</p>
              </div>
            )}
          </div>
          <div className="pr-under-note"><span>✓</span> Il professionista controlla e approva. Pratica organizza le informazioni.</div>
        </section>
      ) : (
        <section className="pr-patient">
          <div className="pr-patient-top"><span className="pr-patient-brand">p. pratica</span><span className="pr-patient-lock">AREA PAZIENTE · ANTEPRIMA</span></div>
          <div className="pr-patient-greeting"><span className="pr-kicker">IL TUO PERCORSO</span><h1>Ciao{patientName ? `, ${patientName}` : ""}.</h1><p>Qui trovi le indicazioni che il tuo professionista ha condiviso con te.</p></div>
          <div className="pr-patient-progress"><div><b>Le tue attività</b><span>{completed} di {tasks.length} completate</span></div><div className="pr-progress"><i style={{ width: tasks.length ? `${completed / tasks.length * 100}%` : "0%" }} /></div></div>
          <div className="pr-patient-tasks">
            {tasks.map((task, index) => <article className={task.done ? "pr-patient-task is-done" : "pr-patient-task"} key={index}><button aria-label={task.done ? "Segna da completare" : "Segna completata"} onClick={() => updateTask(index, { done: !task.done })}>{task.done ? "✓" : ""}</button><div><small>ATTIVITÀ {index + 1}</small><h2>{task.title}</h2><p>{task.detail}</p></div></article>)}
            {tasks.length === 0 && <p className="pr-empty">Non ci sono attività da mostrare.</p>}
          </div>
          <div className="pr-patient-reminder"><span>◷</span><div><b>Ricorda il tuo percorso</b><p>Le attività rimangono qui finché non le completi. In questa anteprima i promemoria non vengono inviati.</p></div></div>
          <button className="pr-patient-new" onClick={() => setView("professional")}>Torna alla vista professionista</button>
        </section>
      )}
      <footer className="pr-footer"><span>pratica</span><span>Anteprima interattiva · Dati dimostrativi</span></footer>
    </main>
  );
}
