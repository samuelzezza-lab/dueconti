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
        width: 300, margin: 2,
        color: { dark: "#142b50", light: "#ffffff" },
      }));
    } finally { setBusy(false); }
  }

  function reset() { setPhoto(null); setQr(""); setCustomerView(false); }

  return <main className="pr-app">
    <header className="pr-header">
      <a className="pr-brand" href="#"><span className="pr-mark">p</span><b>pratica</b></a>
      <span className="pr-header-note">{customerView ? "AREA CLIENTE" : "IL MODO SEMPLICE DI CONDIVIDERE DOCUMENTI"}</span>
    </header>
    {!customerView ? <section className="pr-center">
      <div className="pr-kicker"><span/> CONDIVISIONE DOCUMENTI</div>
      <h1>Dal documento<br/>al cliente. <em>In un attimo.</em></h1>
      <p className="pr-intro">Una foto, un riepilogo chiaro, un QR code da condividere.</p>
      {!photo ? <label className="pr-upload">
        <span className="pr-camera"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7.5h3l1.5-2h7l1.5 2h3A1.5 1.5 0 0 1 21.5 9v9a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18V9A1.5 1.5 0 0 1 4 7.5Z"/><circle cx="12" cy="13" r="3.5"/></svg></span>
        <strong>Carica o scatta una foto</strong>
        <small>JPG o PNG · Usa la fotocamera del dispositivo</small>
        <input type="file" accept="image/*" capture="environment" onChange={e => { setPhoto(e.target.files?.[0] ?? null); setQr(""); }}/>
      </label> : <div className="pr-result">
        <div className="pr-photo-wrap"><img src={preview} alt="Documento selezionato"/><button className="pr-remove" onClick={reset} aria-label="Rimuovi foto">×</button></div>
        {!qr ? <button className="pr-main-button" disabled={busy} onClick={makeQr}>{busy ? "Preparazione..." : "Crea il QR code"} <span>→</span></button> : <div className="pr-qr"><div className="pr-qr-image"><img src={qr} alt="QR code dimostrativo"/></div><strong>Il tuo QR code è pronto</strong><small>Mostra questo codice al cliente. In questa anteprima non apre ancora un documento online.</small><button onClick={() => setCustomerView(true)}>Anteprima cliente <span>→</span></button></div>}
      </div>}
      <div className="pr-trust"><span><i/> Semplice</span><span><i/> Veloce</span><span><i/> Tutto in un QR</span></div>
      <div className="pr-footnote">Anteprima prodotto · Nessun documento viene caricato o condiviso.</div>
    </section> : <section className="pr-customer">
      <div className="pr-customer-top"><span className="pr-customer-mark">p</span><b>pratica</b><span className="pr-customer-status"><i/> CONDIVISO CON TE</span></div>
      <div className="pr-customer-welcome"><div className="pr-kicker">LA TUA AREA DOCUMENTI</div><h1>Il tuo documento,<br/><em>senza complicazioni.</em></h1><p>Il professionista ha condiviso con te questo documento e le indicazioni da seguire.</p></div>
      <article className="pr-customer-document"><div className="pr-customer-doc-head"><b>DOCUMENTO CONDIVISO</b><span>ALLEGATO</span></div><div className="pr-customer-image"><img src={preview} alt="Documento condiviso"/></div><div className="pr-customer-file"><span className="pr-file-icon"><svg viewBox="0 0 24 24"><path d="M6 2.75h8l4 4V21H6z"/><path d="M14 2.75v4h4M9 12h6M9 16h6"/></svg></span><span><b>{photo?.name || "Documento condiviso"}</b><small>Condiviso dal tuo professionista</small></span><span className="pr-open">↗</span></div></article>
      <article className="pr-customer-instructions"><div className="pr-customer-doc-head"><b>RIEPILOGO</b><span>PROSSIMI PASSAGGI</span></div><h2>Cosa devi fare</h2><div className="pr-customer-task"><span>01</span><p><b>Consulta il documento</b><small>Leggi con attenzione le informazioni ricevute.</small></p></div><div className="pr-customer-task"><span>02</span><p><b>Segui le indicazioni</b><small>Completa i passaggi richiesti dal professionista.</small></p></div></article>
      <div className="pr-customer-help">Per qualsiasi dubbio, contatta direttamente il professionista.</div>
      <button className="pr-back" onClick={() => setCustomerView(false)}>← Torna all'anteprima</button>
      <div className="pr-customer-disclaimer">ANTEPRIMA GRAFICA · La condivisione online non è ancora attiva.</div>
    </section>}
  </main>;
}
