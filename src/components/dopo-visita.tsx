"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";

type View = "medico" | "paziente";
type Item = { id: string; label: string; detail: string };

const initialItems: Item[] = [
  { id: "documento", label: "Consulta il documento consegnato", detail: "Leggi il documento originale della visita." },
  { id: "esami", label: "Prepara gli esami richiesti", detail: "Porta con te i referti indicati dal medico." },
  { id: "controllo", label: "Tieni a portata le indicazioni", detail: "Mostra questa scheda al prossimo appuntamento." },
];

export default function DopoVisita() {
  const [view, setView] = useState<View>("medico");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [title, setTitle] = useState("Indicazioni dopo la visita");
  const [summary, setSummary] = useState("Segui le indicazioni riportate nel documento consegnato dal medico. In caso di dubbi, contatta lo studio.");
  const [items, setItems] = useState<Item[]>(initialItems);
  const [qr, setQr] = useState("");
  const [token, setToken] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const ready = Boolean(file && title.trim() && summary.trim());
  const completed = useMemo(() => items.filter(x => x.label.trim()).length, [items]);

  async function createDemo() {
    if (!ready) return;
    const id = crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
    setToken(id);
    // QR contains only a random demo reference, never patient or clinical information.
    const image = await QRCode.toDataURL("DOPOVISITA-DEMO:" + id, { width: 240, margin: 1, color: { dark: "#123d5b", light: "#ffffff" } });
    setQr(image);
    setNotice("Anteprima creata solo in questo browser. Non è un accesso paziente reale.");
  }

  function clearDraft() {
    setFile(null); setQr(""); setToken(""); setNotice("");
    setTitle("Indicazioni dopo la visita");
    setSummary("Segui le indicazioni riportate nel documento consegnato dal medico. In caso di dubbi, contatta lo studio.");
    setItems(initialItems);
  }

  function updateItem(id: string, value: string) {
    setItems(current => current.map(item => item.id === id ? { ...item, label: value } : item));
  }

  return <main className="dv-app">
    <header className="dv-header">
      <a className="dv-brand" href="/"><span className="dv-logo">d<span>.</span></span><span><b>dopo visita</b><small>Le indicazioni, sempre con te.</small></span></a>
      <nav><a href="#come-funziona">Come funziona</a><a href="#sicurezza">Sicurezza</a><a href="#studi">Per gli studi</a></nav>
      <a className="dv-header-cta" href="#prova">Prova il prototipo <span>↗</span></a>
    </header>

    <section className="dv-hero">
      <div className="dv-hero-copy">
        <span className="dv-kicker"><i/> CONTINUITÀ DOPO LA VISITA</span>
        <h1>La visita finisce.<br/><em>Le indicazioni restano.</em></h1>
        <p>Un modo semplice per consegnare al paziente documenti e indicazioni post-visita: il medico usa il telefono, il paziente apre un accesso dedicato.</p>
        <div className="dv-hero-actions"><a className="dv-primary" href="#prova">Prova il flusso <span>→</span></a><a className="dv-text-link" href="#come-funziona">Scopri come funziona</a></div>
        <div className="dv-proof"><span>✓ Nessuna app da installare per il paziente</span><span>✓ Pensato per lo smartphone del medico</span></div>
      </div>
      <div className="dv-hero-art">
        <div className="dv-art-glow"/>
        <div className="dv-phone dv-phone-back"><div className="dv-phone-camera"/><div className="dv-paper"><span>STUDIO MEDICO</span><b>Indicazioni<br/>post-visita</b><i/><i/><i/><i/><small>Documento dimostrativo</small></div></div>
        <div className="dv-phone dv-phone-front"><div className="dv-phone-notch"/><div className="dv-screen-top"><span>09:41</span><span>•••</span></div><div className="dv-patient-mark">d.</div><small>DOPO LA VISITA</small><h3>Le tue indicazioni</h3><div className="dv-screen-card"><b>Documento</b><span>Apri il foglio consegnato</span></div><div className="dv-screen-card"><b>Prossimi passi</b><span>Le attività concordate con il medico</span></div><div className="dv-screen-check">✓ <span>Accesso protetto</span></div></div>
        <div className="dv-float-tag"><span>↗</span> Un passaggio semplice</div>
      </div>
    </section>

    <section className="dv-strip"><div><b>Per il medico</b><span>Una foto, pochi passaggi, invio guidato.</span></div><div><b>Per il paziente</b><span>Documenti e istruzioni in un unico posto.</span></div><div><b>Per lo studio</b><span>Un servizio leggero, senza nuovo hardware.</span></div></section>

    <section className="dv-how" id="come-funziona">
      <div className="dv-section-intro"><span className="dv-kicker">UN FLUSSO, DUE ESPERIENZE</span><h2>Dalla scrivania del medico<br/>al telefono del paziente.</h2><p>Il prodotto deve adattarsi al lavoro dello studio, non aggiungere burocrazia.</p></div>
      <div className="dv-steps">
        <article><span>01</span><div className="dv-step-icon">▧</div><h3>Il medico fotografa</h3><p>Usa la fotocamera dello smartphone per acquisire il documento o le indicazioni da consegnare.</p></article>
        <article><span>02</span><div className="dv-step-icon">✓</div><h3>Controlla e conferma</h3><p>Rivede il documento e, se serve, aggiunge una breve lista di attività. Nessuna interpretazione clinica automatica.</p></article>
        <article><span>03</span><div className="dv-step-icon">⌗</div><h3>Consegna il QR</h3><p>Il paziente riceve un codice per aprire il proprio spazio protetto, senza installare un'app.</p></article>
      </div>
    </section>

    <section className="dv-demo" id="prova">
      <div className="dv-demo-heading"><div><span className="dv-kicker">PROTOTIPO INTERATTIVO</span><h2>Prova il flusso di una visita.</h2><p>Carica un documento di prova e guarda come potrebbe apparire la consegna. Usa esclusivamente immagini e dati fittizi.</p></div><span className="dv-demo-badge">AMBIENTE DIMOSTRATIVO</span></div>
      <div className="dv-workspace">
        <div className="dv-workspace-top"><div className="dv-tabs"><button className={view === "medico" ? "active" : ""} onClick={() => setView("medico")}>Vista medico</button><button className={view === "paziente" ? "active" : ""} onClick={() => setView("paziente")}>Vista paziente</button></div><span><i/> DATI NON INVIATI</span></div>
        {view === "medico" ? <div className="dv-doctor-grid">
          <div className="dv-upload-column">
            <div className="dv-field-label">1. DOCUMENTO DA CONSEGNARE</div>
            <label className="dv-upload">
              {preview ? <img src={preview} alt="Anteprima del documento selezionato"/> : <><span className="dv-upload-icon">＋</span><b>Scatta una foto o scegli un'immagine</b><small>Su smartphone si apre la fotocamera posteriore. Solo immagini, massimo 10 MB.</small></>}
              <input type="file" accept="image/*" capture="environment" onChange={e => { const next = e.target.files?.[0] ?? null; if (next && next.size > 10 * 1024 * 1024) { setNotice("Il file supera 10 MB. Scegli un'immagine più leggera."); e.target.value = ""; return; } setFile(next); setQr(""); setNotice(""); }}/>
            </label>
            {file && <div className="dv-file-row"><span>▧ {file.name}</span><button onClick={() => {setFile(null);setQr("");}}>Rimuovi</button></div>}
            <div className="dv-field-label dv-field-gap">2. RIEPILOGO PER IL PAZIENTE</div>
            <label className="dv-input-label">Titolo<input value={title} onChange={e => setTitle(e.target.value)} maxLength={70}/></label>
            <label className="dv-input-label">Messaggio dello studio<textarea value={summary} onChange={e => setSummary(e.target.value)} rows={3} maxLength={500}/></label>
          </div>
          <div className="dv-instructions">
            <div className="dv-field-label">3. PROMEMORIA FACOLTATIVI</div>
            <p>Puoi rendere più chiare le indicazioni già concordate con il medico. Non inserire diagnosi o terapie nel prototipo.</p>
            {items.map((item, index) => <label className="dv-reminder" key={item.id}><span>{index + 1}</span><input value={item.label} onChange={e => updateItem(item.id, e.target.value)} maxLength={90}/></label>)}
            <div className="dv-demo-callout"><b>Controllo del medico</b><span>Nel prodotto reale, il medico deve approvare ogni informazione prima della consegna. Il sistema non interpreta né modifica le indicazioni cliniche.</span></div>
            <button className="dv-primary dv-create" disabled={!ready} onClick={createDemo}>Genera anteprima QR <span>→</span></button>
            {notice && <p className="dv-notice">{notice}</p>}
            {qr && <div className="dv-qr-result"><img src={qr} alt="QR code dimostrativo"/><div><b>Codice dimostrativo creato</b><span>Riferimento {token}</span><small>Non apre un documento da un altro dispositivo e non deve essere usato con pazienti.</small></div></div>}
          </div>
        </div> : <div className="dv-patient-view">
          <div className="dv-patient-card"><div className="dv-patient-header"><span className="dv-patient-logo">d.</span><span>SPAZIO PAZIENTE · ANTEPRIMA</span><span className="dv-lock">⌑ Protetto</span></div><span className="dv-kicker">DOPO LA VISITA</span><h3>{title || "Le tue indicazioni"}</h3><p>{summary}</p>{preview && <img className="dv-patient-document" src={preview} alt="Documento dimostrativo"/>}<div className="dv-patient-tasks"><b>Le cose da ricordare</b>{items.filter(x => x.label.trim()).map((item,i)=><div key={item.id}><span>{i+1}</span>{item.label}</div>)}</div><small>Questa è soltanto un'anteprima locale: non è un fascicolo sanitario né un servizio di conservazione clinica.</small></div>
        </div>}
      </div>
      <div className="dv-demo-disclaimer"><b>Importante:</b> questo prototipo non carica file su server, non crea account e non consegna documenti reali. Non inserire dati personali, referti, prescrizioni o fotografie di pazienti. QR e schermate sono dimostrativi.
      </div>
    </section>

    <section className="dv-security" id="sicurezza"><div><span className="dv-kicker">PRIVACY PROGETTATA PRIMA DEL CODICE</span><h2>I contenuti clinici<br/><em>non devono essere visibili al gestore.</em></h2><p>La versione reale dovrà cifrare i documenti sul dispositivo prima dell'invio, separare le chiavi dai dati e impedire al gestore della piattaforma di decifrare i contenuti. Anche metadati e accessi richiedono protezione.</p></div><div className="dv-security-list"><article><span>01</span><div><b>Cifratura lato dispositivo</b><p>Il server conserva dati cifrati; le chiavi restano sotto il controllo degli utenti autorizzati.</p></div></article><article><span>02</span><div><b>Accesso verificato</b><p>Il QR identifica una consegna, ma non basta da solo per leggere informazioni sanitarie.</p></div></article><article><span>03</span><div><b>Tracce senza contenuti</b><p>Log tecnici minimizzati, senza registrare diagnosi, testo dei documenti o immagini.</p></div></article><article><span>04</span><div><b>Controllo e revoca</b><p>Il medico può verificare il destinatario, revocare l'accesso e correggere una consegna prima dell'invio.</p></div></article></div></section>

    <section className="dv-pilot" id="studi"><div><span className="dv-kicker">PRIMO PASSO: UNO STUDIO MEDICO</span><h2>Costruiamolo insieme<br/>a chi lo userà davvero.</h2><p>La prima validazione deve avvenire con professionisti disponibili a mettere alla prova il flusso, misurare i tempi e segnalare ogni passaggio inutile.</p></div><div className="dv-pilot-card"><b>Test iniziale consigliato</b><ul><li>1 medico referente</li><li>20–30 consegne simulate</li><li>Misurazione del tempo per invio</li><li>Test di comprensione con pazienti volontari</li><li>Revisione privacy e sicurezza prima dei dati reali</li></ul><span>Prima si valida il flusso. Poi si costruisce l'infrastruttura clinica.</span></div></section>

    <footer className="dv-footer"><a className="dv-brand dv-brand-light" href="#"><span className="dv-logo">d<span>.</span></span><span><b>dopo visita</b><small>Le indicazioni, sempre con te.</small></span></a><div><a href="#come-funziona">Come funziona</a><a href="#sicurezza">Sicurezza</a><a href="#studi">Progetto pilota</a></div><p>Prototipo in fase di validazione. Non sostituisce prescrizioni, cartelle cliniche o indicazioni del professionista sanitario.</p></footer>
  </main>;
}
