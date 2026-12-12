"use client";

import { useMemo, useRef, useState } from "react";

type Step = { id: string; day: string; time: string; title: string; detail: string; critical?: boolean; done?: boolean };
type Plan = { title: string; patient: string; clinic: string; steps: Step[]; bring: string[]; prepare: string[]; alerts: string[] };

const exam: Plan = {
  title: "Preparazione a esame diagnostico", patient: "Mario Rossi", clinic: "Studio Medico Demo",
  alerts: ["L'orario esatto di inizio del digiuno non è presente nel foglio: il medico deve confermarlo.", "Verificare con il medico se la terapia abituale va modificata."],
  bring: ["Tessera sanitaria", "Documento di identità", "Impegnativa e documentazione clinica", "Esami precedenti"],
  prepare: ["Confermare l'appuntamento con la struttura", "Seguire solo le indicazioni di preparazione approvate dal medico"],
  steps: [
    { id: "a", day: "Vigilia · Giorno -1", time: "18:00", title: "Controlla i documenti", detail: "Prepara impegnativa, tessera sanitaria e gli esami precedenti richiesti." },
    { id: "b", day: "Vigilia · Giorno -1", time: "20:00", title: "Verifica le istruzioni sul digiuno", detail: "Il foglio non specifica l'orario di inizio. Chiedi conferma allo studio prima di procedere.", critical: true },
    { id: "c", day: "Giorno dell'esame · Giorno 0", time: "08:00", title: "Presentati alla struttura", detail: "Porta con te tutti i documenti preparati. Segui le indicazioni del personale sanitario." }
  ]
};
const afterVisit: Plan = {
  title: "Istruzioni dopo la visita", patient: "Giulia Bianchi", clinic: "Studio Medico Demo",
  alerts: ["Nel documento demo non è indicata la durata del trattamento: il medico deve inserirla."],
  bring: ["Referto della visita", "Elenco aggiornato dei farmaci assunti"],
  prepare: ["Tieni a disposizione il numero dello studio", "Annota eventuali dubbi da chiedere al medico"],
  steps: [
    { id: "d", day: "Oggi · Giorno 0", time: "09:00", title: "Rileggi il piano concordato", detail: "Controlla le indicazioni consegnate dal medico. Se qualcosa non è chiaro, chiedi allo studio." },
    { id: "e", day: "Oggi · Giorno 0", time: "12:00", title: "Segui la terapia prescritta", detail: "Usa esclusivamente dose e orari riportati nella prescrizione originale, confermati dal medico.", critical: true },
    { id: "f", day: "Domani · Giorno +1", time: "09:00", title: "Controlla il prossimo passaggio", detail: "Verifica con lo studio la durata del trattamento, se non è stata specificata.", critical: true }
  ]
};
const uid = () => Math.random().toString(36).slice(2, 10);

export default function ClinicPulseApp() {
  const [view, setView] = useState<"doctor" | "patient">("doctor");
  const [plan, setPlan] = useState<Plan>(exam);
  const [files, setFiles] = useState<File[]>([]);
  const [published, setPublished] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [family, setFamily] = useState(false);
  const [large, setLarge] = useState(false);
  const [questions, setQuestions] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const done = plan.steps.filter(s => s.done).length;
  const grouped = useMemo(() => plan.steps.reduce<Record<string, Step[]>>((acc, s) => { (acc[s.day] ||= []).push(s); return acc; }, {}), [plan.steps]);
  const patch = (id: string, value: Partial<Step>) => setPlan(p => ({ ...p, steps: p.steps.map(s => s.id === id ? { ...s, ...value } : s) }));
  const load = (p: Plan) => { setPlan({ ...p, steps: p.steps.map(s => ({ ...s, done: false })) }); setPublished(false); setCode(""); setView("doctor"); };
  const analyze = async () => { setBusy(true); await new Promise(r => setTimeout(r, 900)); setPlan(p => ({ ...p, alerts: [...p.alerts, "Analisi dimostrativa: i file sono stati caricati. L'estrazione AI reale sarà attivata dopo la configurazione sicura dell'API."] })); setBusy(false); };
  const publish = () => { if (plan.alerts.length && !window.confirm("Ci sono informazioni da verificare. Hai controllato e completato gli alert clinici?")) return; setCode(Math.random().toString(36).slice(2, 8).toUpperCase()); setPublished(true); setView("patient"); };
  const speak = () => { if (typeof SpeechSynthesisUtterance === "undefined" || typeof window.speechSynthesis === "undefined") { window.alert("Sintesi vocale non disponibile in questo browser."); return; } const text = plan.steps.map(s => `${s.day}, ore ${s.time}. ${s.title}. ${s.detail}`).join(". "); const utterance = new SpeechSynthesisUtterance(text); utterance.lang = "it-IT"; window.speechSynthesis.cancel(); window.speechSynthesis.speak(utterance); };
  const addStep = () => { const s = { id: uid(), day: "Oggi · Giorno 0", time: "09:00", title: "Nuovo passaggio", detail: "Descrivi l'azione approvata dal medico." }; setPlan(p => ({ ...p, steps: [...p.steps, s] })); setEditing(s.id); };
  const move = (id: string, delta: number) => setPlan(p => { const arr = [...p.steps]; const i = arr.findIndex(s => s.id === id); const j = i + delta; if (j < 0 || j >= arr.length) return p; [arr[i], arr[j]] = [arr[j], arr[i]]; return { ...p, steps: arr }; });
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/?piano=${code}` : "";

  return <main className={`cp-shell ${large ? "cp-large" : ""}`}>
    <header className="cp-topbar">
      <a className="cp-brand" href="/" aria-label="ClinicPulse home"><span className="cp-brand-mark"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 5v22M5 16h22" /><path d="M8.5 8.5 23.5 23.5M23.5 8.5 8.5 23.5" opacity=".32"/></svg></span><span>clinic<span>pulse</span></span></a>
      <div className="cp-top-meta"><span className="cp-live-dot"/> Workspace demo <span className="cp-meta-sep"/> <span>Studio Medico Demo</span></div>
      <div className="cp-switch" role="tablist" aria-label="Seleziona vista"><button className={view === "doctor" ? "active" : ""} onClick={() => setView("doctor")}> <span>✚</span> Studio medico</button><button className={view === "patient" ? "active" : ""} onClick={() => setView("patient")}><span>♡</span> Paziente</button></div>
    </header>

    {view === "doctor" ? <div className="cp-workspace">
      <aside className="cp-sidebar">
        <div className="cp-side-label">WORKSPACE</div><button className="cp-nav active"><span>▤</span> Nuovo piano</button><button className="cp-nav" onClick={() => load(exam)}><span>◷</span> Preparazione esame</button><button className="cp-nav" onClick={() => load(afterVisit)}><span>♡</span> Post-visita</button>
        <div className="cp-side-bottom"><div className="cp-help-icon">?</div><b>Serve una mano?</b><p>Il piano viene sempre verificato dal professionista prima dell'invio.</p></div>
      </aside>
      <section className="cp-main">
        <div className="cp-page-heading"><div><div className="cp-eyebrow">GESTIONE PAZIENTE <span>•</span> NUOVO DOCUMENTO</div><h1>Trasforma i fogli in<br/><em>un piano semplice.</em></h1><p>Carica le istruzioni, controlla i punti importanti e invia al paziente un percorso chiaro da seguire.</p></div><div className="cp-step-indicator"><span>01</span><i/><span>02</span><i/><span>03</span></div></div>
        <div className="cp-doctor-grid">
          <div className="cp-column">
            <section className="cp-card cp-upload-card">
              <div className="cp-card-head"><div><span className="cp-icon-box blue">↥</span><div><h2>Carica i documenti</h2><p>Foto, scansioni o PDF consegnati al paziente.</p></div></div><span className="cp-count">{files.length} FILE</span></div>
              <button className="cp-dropzone" onClick={() => inputRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); setFiles(v => [...v, ...Array.from(e.dataTransfer.files).filter(f => f.type.startsWith("image/") || f.type === "application/pdf")]); }}>
                <span className="cp-upload-symbol">↑</span><b>Trascina qui i tuoi fogli</b><span>oppure <u>sfoglia i file</u></span><small>JPG, PNG, WEBP o PDF · max 8 MB per file</small>
              </button>
              <input ref={inputRef} className="cp-hidden-input" type="file" accept="image/*,application/pdf" capture="environment" multiple onChange={e => setFiles(v => [...v, ...Array.from(e.target.files || [])])}/>
              {files.length > 0 && <div className="cp-file-list">{files.map((f, i) => <div className="cp-file" key={i}><span>▧</span><div><b>{f.name}</b><small>{(f.size / 1024 / 1024).toFixed(1)} MB</small></div><button aria-label="Rimuovi file" onClick={() => setFiles(v => v.filter((_, n) => n !== i))}>×</button></div>)}</div>}
              <button className="cp-primary cp-full" disabled={!files.length || busy} onClick={analyze}>{busy ? <><span className="cp-spinner"/> Analisi in corso…</> : <>✧ Analizza i fogli <span>→</span></>}</button>
              <div className="cp-secure-note"><span>⌑</span> I documenti sono trattati come informazioni riservate. In questa demo non vengono caricati su un server.</div>
            </section>
            <section className="cp-card cp-quality">
              <div className="cp-section-title"><div><span className="cp-icon-box amber">!</span><div><h2>Controllo qualità</h2><p>Elementi da verificare prima dell'invio.</p></div></div><span className="cp-alert-count">{plan.alerts.length} DA VERIFICARE</span></div>
              {plan.alerts.length ? plan.alerts.map((a, i) => <div className="cp-alert" key={i}><span>!</span><p>{a}</p><button aria-label="Rimuovi avviso" onClick={() => setPlan(p => ({ ...p, alerts: p.alerts.filter((_, n) => n !== i) }))}>×</button></div>) : <div className="cp-clear"><span>✓</span> Nessun elemento da verificare.</div>}
              <div className="cp-quality-foot">Il sistema segnala i dubbi: la decisione clinica resta al medico.</div>
            </section>
          </div>
          <div className="cp-column">
            <section className="cp-card cp-editor">
              <div className="cp-card-head"><div><span className="cp-icon-box violet">☷</span><div><h2>Anteprima del piano</h2><p>Modifica le istruzioni prima di condividerle.</p></div></div><span className="cp-draft-pill">BOZZA</span></div>
              <div className="cp-patient-mini"><div className="cp-avatar">{plan.patient.split(" ").map(x => x[0]).slice(0, 2).join("")}</div><div><small>PIANO PER</small><b>{plan.patient}</b><span>{plan.clinic}</span></div><button onClick={() => { const name = window.prompt("Nome paziente", plan.patient); if (name) setPlan(p => ({ ...p, patient: name })); }}>Modifica</button></div>
              <div className="cp-timeline-head"><b>Programma operativo</b><span>{plan.steps.length} PASSAGGI</span></div>
              {Object.entries(grouped).map(([day, steps]) => <div className="cp-day-group" key={day}><div className="cp-day-label"><span/>{day}</div>{steps.map(s => <div className="cp-edit-step" key={s.id}>
                {editing === s.id ? <div className="cp-step-form"><div className="cp-form-row"><label>Giorno<select value={s.day} onChange={e => patch(s.id, { day: e.target.value })}><option>Vigilia · Giorno -1</option><option>Giorno dell'esame · Giorno 0</option><option>Oggi · Giorno 0</option><option>Domani · Giorno +1</option><option>Tra 2 giorni · Giorno +2</option></select></label><label>Ora<input type="time" value={s.time} onChange={e => patch(s.id, { time: e.target.value })}/></label></div><label>Azione<input value={s.title} onChange={e => patch(s.id, { title: e.target.value })}/></label><label>Spiegazione<textarea rows={2} value={s.detail} onChange={e => patch(s.id, { detail: e.target.value })}/></label><label className="cp-check-label"><input type="checkbox" checked={!!s.critical} onChange={e => patch(s.id, { critical: e.target.checked })}/> Passaggio importante</label><button className="cp-text-button" onClick={() => setEditing(null)}>Salva modifica</button></div> : <><div className="cp-time">{s.time}</div><div className="cp-step-copy"><b>{s.title} {s.critical && <span className="cp-critical">IMPORTANTE</span>}</b><p>{s.detail}</p><div className="cp-step-tools"><button onClick={() => setEditing(s.id)}>Modifica</button><button onClick={() => move(s.id, -1)}>↑</button><button onClick={() => move(s.id, 1)}>↓</button><button onClick={() => setPlan(p => ({ ...p, steps: p.steps.filter(x => x.id !== s.id) }))}>Elimina</button></div></div></>}
              </div>)}</div>)}
              <button className="cp-add-step" onClick={addStep}>＋ Aggiungi un passaggio</button>
              <div className="cp-two-fields"><label>Cosa portare<textarea rows={4} value={plan.bring.join("\n")} onChange={e => setPlan(p => ({ ...p, bring: e.target.value.split("\n") }))}/></label><label>Cosa preparare<textarea rows={4} value={plan.prepare.join("\n")} onChange={e => setPlan(p => ({ ...p, prepare: e.target.value.split("\n") }))}/></label></div>
              <button className="cp-primary cp-full cp-send" onClick={publish}>Approva e genera link paziente <span>→</span></button>
            </section>
          </div>
        </div>
      </section>
    </div> : <section className="cp-patient-view">
      <div className="cp-patient-banner"><div><div className="cp-eyebrow">IL TUO PIANO PERSONALE <span>•</span> {plan.clinic}</div><h1>Ciao {plan.patient.split(" ")[0]},<br/><em>ecco cosa fare.</em></h1><p>Abbiamo organizzato le indicazioni del tuo medico in pochi passaggi semplici.</p></div><div className="cp-patient-badge"><span>♡</span><b>Ci siamo.</b><small>Un passo alla volta.</small></div></div>
      {plan.alerts.length > 0 && <div className="cp-patient-warning"><span>!</span><div><b>Un'informazione da chiarire</b><p>Prima di procedere, contatta lo studio per verificare le note evidenziate nel piano.</p></div></div>}
      <div className="cp-patient-actions"><button onClick={() => setFamily(v => !v)} className={family ? "selected" : ""}>♡ {family ? "Vista famiglia attiva" : "Modalità famiglia"}</button><button onClick={() => setLarge(v => !v)}>Aa Alta leggibilità</button><button onClick={() => window.print()}>▤ Stampa</button><button onClick={speak}>▶ Ascolta a voce</button></div>
      {family && <div className="cp-caregiver-note">Vista per chi ti aiuta: accompagna la persona nei passaggi e spunta le attività insieme a lei. Per dubbi clinici, contatta sempre lo studio.</div>}
      <div className="cp-patient-grid"><div className="cp-card cp-patient-timeline"><div className="cp-patient-card-head"><div><span className="cp-eyebrow">IL TUO PERCORSO</span><h2>Passo dopo passo</h2></div><span className="cp-progress">{done}/{plan.steps.length} fatti</span></div><div className="cp-progress-track"><span style={{ width: `${plan.steps.length ? done / plan.steps.length * 100 : 0}%` }}/></div>
        {Object.entries(grouped).map(([day, steps]) => <div className="cp-patient-day" key={day}><div className="cp-day-label"><span/>{day}</div>{steps.map(s => <div className={`cp-patient-step ${s.done ? "is-done" : ""}`} key={s.id}><div className="cp-patient-time">{s.time}</div><div className="cp-patient-step-copy"><b>{s.title} {s.critical && <span className="cp-critical">IMPORTANTE</span>}</b><p>{s.detail}</p></div><label className="cp-done-check"><input type="checkbox" checked={!!s.done} onChange={e => patch(s.id, { done: e.target.checked })}/><span>✓</span></label></div>)}</div>)}
      </div><div className="cp-patient-side"><div className="cp-card cp-check-card"><span className="cp-icon-box blue">▣</span><h2>Da non dimenticare</h2><h3>Cosa portare</h3>{plan.bring.filter(Boolean).map((x, i) => <div className="cp-list-line" key={i}><span>✓</span>{x}</div>)}<h3>Cosa preparare</h3>{plan.prepare.filter(Boolean).map((x, i) => <div className="cp-list-line" key={i}><span>✓</span>{x}</div>)}</div>
      <div className="cp-card cp-question-card"><span className="cp-icon-box violet">?</span><h2>Hai qualche dubbio?</h2><p>Segna qui le domande da ricordare quando parlerai con il medico.</p><div className="cp-question-input"><input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Scrivi la tua domanda…"/><button onClick={() => { if (draft.trim()) { setQuestions(q => [...q, draft.trim()]); setDraft(""); } }}>＋</button></div>{questions.map((q, i) => <div className="cp-saved-question" key={i}>{q}<button onClick={() => setQuestions(qs => qs.filter((_, n) => n !== i))}>×</button></div>)}</div></div></div>
      {published && <div className="cp-share-box"><b>Link demo generato</b><p>Codice di condivisione: <strong>{code}</strong></p><div>{shareUrl}</div><button onClick={() => navigator.clipboard?.writeText(shareUrl)}>Copia link</button><small>Questo link è dimostrativo: per la condivisione pubblica persistente serve attivare database e token sicuri.</small></div>}
      <div className="cp-medical-disclaimer">ClinicPulse riorganizza e rende più comprensibili le istruzioni fornite dal medico. Non sostituisce il parere clinico, non formula diagnosi e non modifica autonomamente terapie o prescrizioni. In caso di dubbi, contatta lo studio o il professionista sanitario.</div>
    </section>}
    {view === "doctor" && <div className="cp-medical-disclaimer cp-bottom-disclaimer">ClinicPulse riorganizza e chiarisce le istruzioni del medico. Ogni piano deve essere verificato e approvato dal professionista prima dell'invio al paziente.</div>}
  </main>;
}
