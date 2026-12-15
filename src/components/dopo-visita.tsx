"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";

type Audience = "professionista" | "cliente";
type Area = "Banca" | "Sanità" | "Commercialista" | "Azienda" | "Ufficio pubblico" | "Altro";
type Task = { id: string; text: string };

const areas: Area[] = ["Banca", "Sanità", "Commercialista", "Azienda", "Ufficio pubblico", "Altro"];
const starterTasks: Task[] = [
  { id: "1", text: "Controlla le informazioni nel documento" },
  { id: "2", text: "Prepara i documenti richiesti" },
  { id: "3", text: "Rispetta la scadenza indicata dall'ufficio" },
];

export default function Pratica() {
  const [audience, setAudience] = useState<Audience>("professionista");
  const [area, setArea] = useState<Area>("Banca");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [title, setTitle] = useState("Documenti per la tua pratica");
  const [summary, setSummary] = useState("Abbiamo organizzato qui il documento e i prossimi passaggi da completare.");
  const [tasks, setTasks] = useState<Task[]>(starterTasks);
  const [deadline, setDeadline] = useState("");
  const [qr, setQr] = useState("");
  const [reference, setReference] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const valid = Boolean(file && title.trim() && summary.trim());
  const taskCount = useMemo(() => tasks.filter(task => task.text.trim()).length, [tasks]);

  async function createPreview() {
    if (!valid) return;
    const id = crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase();
    setReference(id);
    const data = await QRCode.toDataURL("PRATICA-DEMO:" + id, {
      width: 220, margin: 1,
      color: { dark: "#dce9ff", light: "#101a2b" },
    });
    setQr(data);
    setNotice("Anteprima locale generata. Il codice non apre una pratica reale.");
  }

  function updateTask(id: string, text: string) {
    setTasks(current => current.map(task => task.id === id ? { ...task, text } : task));
  }

  function reset() {
    setFile(null); setQr(""); setReference(""); setNotice("");
    setTitle("Documenti per la tua pratica");
    setSummary("Abbiamo organizzato qui il documento e i prossimi passaggi da completare.");
    setTasks(starterTasks); setDeadline("");
  }

  return <main className="pr-app">
    <header className="pr-header">
      <a className="pr-brand" href="#" aria-label="Pratica home"><span className="pr-mark">p<span>.</span></span><span><b>pratica</b><small>Documenti chiari. Prossimi passi.</small></span></a>
      <nav><a href="#funziona">Come funziona</a><a href="#strumento">Lo strumento</a><a href="#sicurezza">Sicurezza</a></nav>
      <button className="pr-login" onClick={() => document.getElementById("strumento")?.scrollIntoView({ behavior: "smooth" })}>Apri la demo <span>↗</span></button>
    </header>

    <section className="pr-hero">
      <div className="pr-hero-copy">
        <div className="pr-eyebrow"><i/> UNA PIATTAFORMA, OGNI SETTORE</div>
        <h1>Un documento.<br/><em>Tutti i prossimi passi.</em></h1>
        <p>Pratica trasforma documenti e comunicazioni in una pagina semplice da consultare, con riepiloghi e attività da completare. Per professionisti, uffici e clienti.</p>
        <div className="pr-actions"><a className="pr-primary" href="#strumento">Prova l'esperienza <span>→</span></a><a className="pr-secondary" href="#funziona">Scopri come funziona</a></div>
        <div className="pr-trust"><span><b>01</b> Carica o fotografa</span><span><b>02</b> Organizza le informazioni</span><span><b>03</b> Consegna con un QR</span></div>
      </div>
      <div className="pr-visual" aria-label="Anteprima illustrativa di una pratica digitale">
        <div className="pr-orbit pr-orbit-one"/><div className="pr-orbit pr-orbit-two"/>
        <div className="pr-doc-float"><div className="pr-doc-top"><span>DOCUMENTO</span><span>PDF</span></div><div className="pr-doc-icon">▤</div><b>Richiesta documenti</b><i/><i/><i/><div className="pr-doc-stamp">DA COMPLETARE</div></div>
        <div className="pr-device"><div className="pr-device-bar"><span>9:41</span><span>•••</span></div><div className="pr-mini-brand">p.</div><small>LA TUA AREA</small><h3>La tua pratica</h3><p>Riepilogo e prossimi passaggi</p><div className="pr-mini-card"><span className="pr-mini-symbol">▤</span><span><b>Documento</b><small>Apri il file condiviso</small></span><strong>↗</strong></div><div className="pr-mini-card"><span className="pr-mini-symbol">✓</span><span><b>Attività</b><small>3 passaggi da completare</small></span><strong>→</strong></div><div className="pr-mini-progress"><span/><span/></div><div className="pr-mini-caption">Tutto in un unico posto.</div></div>
        <div className="pr-floating-note"><span>✓</span> Un percorso più semplice</div>
      </div>
    </section>

    <section className="pr-audience">
      <div><span className="pr-label">PROGETTATO PER PIÙ SETTORI</span><b>Un solo strumento, esigenze diverse.</b></div>
      <div className="pr-area-list">{areas.map(item => <span key={item}>{item}</span>)}</div>
    </section>

    <section className="pr-how" id="funziona">
      <div className="pr-section-head"><div className="pr-eyebrow">DAL DOCUMENTO ALL'AZIONE</div><h2>Meno passaggi persi.<br/><em>Più chiarezza per tutti.</em></h2><p>Chi lavora crea una consegna ordinata. Chi la riceve sa dove trovare il documento e cosa fare dopo.</p></div>
      <div className="pr-steps">
        <article><span className="pr-step-number">01 / ACQUISISCI</span><div className="pr-step-icon">↗</div><h3>Fotografa o carica</h3><p>Parti da una foto, un PDF o un documento già pronto. Nessuna procedura complicata.</p></article>
        <article><span className="pr-step-number">02 / ORGANIZZA</span><div className="pr-step-icon">⌘</div><h3>Riepiloga e verifica</h3><p>Le informazioni diventano un riepilogo leggibile e una lista di passaggi, controllati da chi prepara la pratica.</p></article>
        <article><span className="pr-step-number">03 / CONDIVIDI</span><div className="pr-step-icon">▦</div><h3>Consegna al cliente</h3><p>Un QR porta alla pagina dedicata, dove consultare documenti, istruzioni e attività.</p></article>
      </div>
    </section>

    <section className="pr-demo" id="strumento">
      <div className="pr-demo-head"><div><div className="pr-eyebrow">ESPERIENZA INTERATTIVA</div><h2>Entra in Pratica.</h2><p>Prova il flusso con un documento fittizio. Questa demo funziona soltanto nel browser.</p></div><span className="pr-demo-status"><i/> PROTOTIPO LOCALE</span></div>
      <div className="pr-console">
        <aside className="pr-sidebar"><div className="pr-side-label">AREA DI LAVORO</div><button className={audience === "professionista" ? "pr-side-active" : ""} onClick={() => setAudience("professionista")}><span>▣</span> Professionista</button><button className={audience === "cliente" ? "pr-side-active" : ""} onClick={() => setAudience("cliente")}><span>◉</span> Cliente</button><div className="pr-side-bottom"><span className="pr-side-avatar">P</span><span><b>Pratica demo</b><small>Ambiente dimostrativo</small></span></div></aside>
        <div className="pr-main-panel">
          <div className="pr-panel-top"><div><span>WORKSPACE</span><b>{audience === "professionista" ? "Crea una consegna" : "Anteprima cliente"}</b></div><span className="pr-private"><i/> DATI NON INVIATI</span></div>
          {audience === "professionista" ? <div className="pr-editor">
            <div className="pr-editor-main">
              <div className="pr-field-title"><span>01</span> CONTESTO DELLA PRATICA</div>
              <label className="pr-form-label">Settore<select value={area} onChange={e => setArea(e.target.value as Area)}>{areas.map(item => <option key={item}>{item}</option>)}</select></label>
              <div className="pr-field-title pr-space"><span>02</span> DOCUMENTO</div>
              <label className="pr-file">
                {preview ? <img src={preview} alt="Anteprima del documento caricato"/> : <><span className="pr-upload-icon">＋</span><b>Carica un documento o scatta una foto</b><small>Immagini e PDF · massimo 10 MB · solo file dimostrativi</small></>}
                <input type="file" accept="image/*,application/pdf" capture="environment" onChange={e => { const next = e.target.files?.[0] ?? null; if (next && next.size > 10 * 1024 * 1024) { setNotice("Il file supera 10 MB."); e.target.value = ""; return; } setFile(next); setQr(""); setNotice(""); }}/>
              </label>
              {file && <div className="pr-file-meta"><span>▤ {file.name}</span><button onClick={() => {setFile(null);setQr("");}}>Rimuovi</button></div>}
              <div className="pr-field-title pr-space"><span>03</span> INFORMAZIONI PER IL CLIENTE</div>
              <label className="pr-form-label">Titolo<input value={title} onChange={e => setTitle(e.target.value)} maxLength={80}/></label>
              <label className="pr-form-label">Riepilogo<textarea value={summary} onChange={e => setSummary(e.target.value)} rows={3} maxLength={600}/></label>
            </div>
            <div className="pr-editor-side">
              <div className="pr-field-title"><span>04</span> PROSSIMI PASSAGGI</div>
              <p>Inserisci le attività che il cliente deve ricordare. Nel prodotto completo potranno essere suggerite dall'AI e poi verificate.</p>
              {tasks.map((task, index) => <label className="pr-task-input" key={task.id}><span>{String(index + 1).padStart(2, "0")}</span><input value={task.text} onChange={e => updateTask(task.id, e.target.value)} maxLength={110}/></label>)}
              <button className="pr-add-task" onClick={() => setTasks(current => [...current, { id: crypto.randomUUID(), text: "" }])}>＋ Aggiungi un passaggio</button>
              <label className="pr-form-label pr-deadline">Scadenza (facoltativa)<input type="date" value={deadline} onChange={e => setDeadline(e.target.value)}/></label>
              <div className="pr-review-note"><b>Verifica prima della consegna</b><span>Chi crea la pratica deve controllare e approvare ogni informazione. Nessun invio automatico.</span></div>
              <button className="pr-primary pr-generate" disabled={!valid} onClick={createPreview}>Genera QR dimostrativo <span>→</span></button>
              {notice && <p className="pr-notice">{notice}</p>}
              {qr && <div className="pr-qr-result"><img src={qr} alt="QR code dimostrativo"/><span><b>QR creato</b><small>Riferimento {reference}</small><small>Non apre una pagina da altri dispositivi.</small></span></div>}
              <button className="pr-reset" onClick={reset}>Azzera la demo</button>
            </div>
          </div> : <div className="pr-client-preview">
            <div className="pr-client-card"><div className="pr-client-top"><span className="pr-mini-brand">p.</span><span>AREA CLIENTE <b>· {area.toUpperCase()}</b></span><span className="pr-secure">◈ DEMO</span></div><div className="pr-eyebrow">LA TUA PRATICA</div><h3>{title || "La tua pratica"}</h3><p>{summary}</p>{preview && <img className="pr-client-file" src={preview} alt="Documento dimostrativo"/>}{file?.type === "application/pdf" && <div className="pr-pdf-placeholder">▤ {file.name} · PDF selezionato</div>}<div className="pr-client-list"><b>Prossimi passaggi</b>{tasks.filter(task => task.text.trim()).map((task, index) => <div key={task.id}><span>{String(index + 1).padStart(2, "0")}</span>{task.text}</div>)}</div>{deadline && <div className="pr-client-deadline">◷ Scadenza indicata: {deadline}</div>}<small>Anteprima locale. Non è una consegna reale e non contiene dati di un cliente.</small></div>
          </div>}
        </div>
      </div>
      <div className="pr-demo-warning"><b>Solo dimostrazione:</b> i file restano nel browser. Non sono caricati su un server, non viene chiamata l'API Claude e il QR contiene soltanto un riferimento casuale, non un collegamento a documenti reali. Usa esclusivamente dati inventati.</div>
    </section>

    <section className="pr-ai">
      <div><div className="pr-eyebrow">INTELLIGENZA ARTIFICIALE, CON CONTROLLO</div><h2>Capire un documento<br/><em>è solo l'inizio.</em></h2><p>La direzione del prodotto è aiutare a trasformare contenuti complessi in un riepilogo chiaro, attività e scadenze. L'AI potrà preparare una bozza; il professionista mantiene sempre il controllo prima della condivisione.</p></div>
      <div className="pr-ai-card"><div className="pr-ai-card-top"><span>PRATICA INTELLIGENTE</span><span>IN PROGETTAZIONE</span></div><div className="pr-ai-file"><span>▤</span><div><b>Documento caricato</b><small>Foto, PDF o scansione</small></div><span className="pr-ai-check">✓</span></div><div className="pr-ai-line"/><div className="pr-ai-output"><span>RIEPILOGO</span><b>Informazioni principali</b><i/><i/><i className="short"/></div><div className="pr-ai-output pr-ai-output-task"><span>AZIONI DA VERIFICARE</span><b>Passaggi suggeriti</b><div>01&nbsp; Attività da completare</div><div>02&nbsp; Documento da preparare</div></div><div className="pr-ai-foot">La bozza non viene condivisa senza approvazione.</div></div>
    </section>

    <section className="pr-security" id="sicurezza"><div><div className="pr-eyebrow">PRIVACY E AFFIDABILITÀ</div><h2>I tuoi documenti<br/><em>meritano attenzione.</em></h2><p>La versione reale dovrà proteggere i documenti in base alla sensibilità dei dati, con accessi verificati, conservazione controllata e cifratura. Le garanzie tecniche e legali saranno definite e verificate prima del lancio.</p></div><div className="pr-security-points"><article><span>01</span><div><b>Accesso riservato</b><p>Un QR non deve essere sufficiente da solo per aprire documenti sensibili.</p></div></article><article><span>02</span><div><b>Controllo del professionista</b><p>Riepiloghi e attività devono essere verificati prima di essere consegnati.</p></div></article><article><span>03</span><div><b>Dati protetti</b><p>Architettura, cifratura, permessi e tempi di conservazione progettati prima dei dati reali.</p></div></article></div></section>

    <footer className="pr-footer"><a className="pr-brand pr-brand-footer" href="#"><span className="pr-mark">p<span>.</span></span><span><b>pratica</b><small>Documenti chiari. Prossimi passi.</small></span></a><div><a href="#funziona">Come funziona</a><a href="#strumento">Prova la demo</a><a href="#sicurezza">Sicurezza</a></div><p>Pratica è un prototipo in fase di progettazione. Non usare documenti reali o dati personali.</p><span className="pr-copyright">© 2026 PRATICA</span></footer>
  </main>;
}
