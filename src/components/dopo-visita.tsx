"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function Pratica() {
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [qr, setQr] = useState("");
  const [busy, setBusy] = useState(false);
  const [customerView, setCustomerView] = useState(false);

  useEffect(() => {
    if (!photo) { setPreview(""); return; }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  async function makeQr() {
    if (!photo) return;
    setBusy(true);
    try {
      const id = crypto.randomUUID();
      setQr(await QRCode.toDataURL("PRATICA-DEMO:" + id, {
        width: 280, margin: 2,
        color: { dark: "#eaf1ff", light: "#101a2b" },
      }));
    } finally { setBusy(false); }
  }

  function reset() { setPhoto(null); setQr(""); setCustomerView(false); }

  return <main className="pr-app">
    <header className="pr-header">
      <a className="pr-brand" href="#"><span className="pr-mark">p.</span><b>pratica</b></a>
      <span className="pr-header-note">{customerView ? "ANTEPRIMA CLIENTE" : "DOCUMENTI, IN MODO SEMPLICE"}</span>
    </header>
    {!customerView ? <section className="pr-center">
      <div className="pr-eyebrow"><span/> PER PROFESSIONISTI E UFFICI</div>
      <h1>Una foto.<br/><em>Un QR code.</em></h1>
      <p className="pr-intro">Fotografa o carica un documento. Pratica lo trasforma in una consegna semplice da condividere con il cliente.</p>
      {!photo ? <label className="pr-upload">
        <span className="pr-camera">＋</span>
        <strong>Scatta una foto o carica un documento</strong>
        <small>Seleziona un'immagine dal dispositivo o usa la fotocamera</small>
        <input type="file" accept="image/*" capture="environment" onChange={e => { setPhoto(e.target.files?.[0] ?? null); setQr(""); }}/>
      </label> : <div className="pr-result">
        <div className="pr-photo-wrap"><img src={preview} alt="Documento selezionato"/><button className="pr-remove" onClick={reset} aria-label="Rimuovi foto">×</button></div>
        {!qr ? <button className="pr-main-button" disabled={busy} onClick={makeQr}>{busy ? "Creo il codice..." : "Genera codice QR"} <span>→</span></button> : <div className="pr-qr"><img src={qr} alt="QR code dimostrativo"/><strong>QR code creato</strong><small>Il cliente vedrà la pagina di esempio qui sotto. Il collegamento reale sarà attivato con il sistema di condivisione.</small><button onClick={() => setCustomerView(true)}>Guarda cosa vede il cliente <span>→</span></button></div>}
      </div>}
      <div className="pr-flow"><span>01 <b>FOTO</b></span><i/><span>02 <b>ANALISI</b></span><i/><span>03 <b>QR CODE</b></span></div>
      <div className="pr-footnote">Demo: usa solo immagini di prova. Nessun documento viene caricato o condiviso.</div>
    </section> : <section className="pr-customer">
      <div className="pr-customer-top"><span className="pr-customer-mark">p.</span><span>PRATICA CONDIVISA</span><span className="pr-lock">ACCESSO RISERVATO</span></div>
      <div className="pr-customer-welcome"><div className="pr-eyebrow"><span/> LA TUA AREA</div><h1>La tua pratica,<br/><em>tutto in un posto.</em></h1><p>Qui trovi il documento che ti è stato consegnato e le indicazioni da seguire.</p></div>
      <article className="pr-customer-document"><div className="pr-customer-doc-head"><span>DOCUMENTO</span><span>ALLEGATO</span></div><div className="pr-customer-image"><img src={preview} alt="Documento condiviso"/></div><div className="pr-customer-file"><span className="pr-file-icon">▤</span><span><b>{photo?.name || "Documento condiviso"}</b><small>Documento ricevuto dal professionista</small></span><span className="pr-open">↗</span></div></article>
      <article className="pr-customer-instructions"><div className="pr-customer-doc-head"><span>DA FARE</span><span>ISTRUZIONI</span></div><h2>Prossimi passaggi</h2><div className="pr-customer-task"><span>1</span><p><b>Leggi il documento</b><small>Controlla le informazioni contenute nel file.</small></p></div><div className="pr-customer-task"><span>2</span><p><b>Segui le indicazioni ricevute</b><small>Completa le attività richieste dal professionista.</small></p></div><div className="pr-customer-task"><span>3</span><p><b>Conserva questa pagina</b><small>Ritrova qui il documento e le istruzioni.</small></p></div></article>
      <div className="pr-customer-help">Hai dubbi? Contatta il professionista che ti ha consegnato questa pratica.</div>
      <button className="pr-back" onClick={() => setCustomerView(false)}>← Torna alla creazione</button>
      <div className="pr-customer-disclaimer">ANTEPRIMA GRAFICA · Non è ancora una pagina condivisa online.</div>
    </section>}
  </main>;
}
