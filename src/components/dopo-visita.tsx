"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function Pratica() {
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [qr, setQr] = useState("");
  const [busy, setBusy] = useState(false);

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

  function reset() { setPhoto(null); setQr(""); }

  return <main className="pr-app">
    <header className="pr-header">
      <a className="pr-brand" href="#"><span className="pr-mark">p.</span><b>pratica</b></a>
      <span className="pr-header-note">DOCUMENTI, IN MODO SEMPLICE</span>
    </header>
    <section className="pr-center">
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
        {!qr ? <button className="pr-main-button" disabled={busy} onClick={makeQr}>{busy ? "Creo il codice..." : "Genera codice QR"} <span>→</span></button> : <div className="pr-qr"><img src={qr} alt="QR code dimostrativo"/><strong>QR code creato</strong><small>Questa è un'anteprima: il collegamento al documento e l'analisi AI saranno attivati nella versione completa.</small><button onClick={reset}>Crea una nuova pratica</button></div>}
      </div>}

      <div className="pr-flow"><span>01 <b>FOTO</b></span><i/><span>02 <b>ANALISI</b></span><i/><span>03 <b>QR CODE</b></span></div>
      <div className="pr-footnote">Demo: usa solo immagini di prova. Nessun documento viene caricato o condiviso.</div>
    </section>
  </main>;
}
