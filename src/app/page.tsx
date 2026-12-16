"use client";

import { useRef, useState } from "react";
import "./clinic-demo.css";

type Section = "home" | "documents" | "practices" | "translate";

const tools = [
  { id: "documents" as const, number: "01", title: "Documenti AI", description: "Leggi, comprendi e lavora sui documenti dello studio.", icon: "▤" },
  { id: "practices" as const, number: "02", title: "Controllo pratiche", description: "Controlla che documenti e informazioni siano completi.", icon: "✓" },
  { id: "translate" as const, number: "03", title: "Traduttore sanitario", description: "Prepara comunicazioni chiare per ogni paziente.", icon: "文" },
];

export default function HomePage() {
  const [section, setSection] = useState<Section>("home");
  const [document, setDocument] = useState<File | null>(null);
  const [practice, setPractice] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [language, setLanguage] = useState("Inglese");
  const fileRef = useRef<HTMLInputElement>(null);
  const practiceRef = useRef<HTMLInputElement>(null);

  const activeTool = tools.find((tool) => tool.id === section);

  function chooseFile(file: File | undefined, target: "document" | "practice") {
    if (!file) return;
    if (target === "document") setDocument(file);
    else setPractice(file);
  }

  return (
    <main className="medora-app">
      <aside className="medora-sidebar">
        <button className="medora-brand" onClick={() => setSection("home")} aria-label="Torna alla home">
          <span className="medora-logo">+</span>
          <span className="medora-brand-name">medora</span>
        </button>
        <div className="sidebar-label">IL TUO SPAZIO</div>
        <nav className="medora-nav" aria-label="Navigazione principale">
          <button className={section === "home" ? "selected" : ""} onClick={() => setSection("home")}><span>⌂</span> Panoramica</button>
          {tools.map((tool) => (
            <button key={tool.id} className={section === tool.id ? "selected" : ""} onClick={() => setSection(tool.id)}>
              <span>{tool.icon}</span>{tool.title}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help-icon">?</div>
          <p>Uno spazio semplice per il lavoro quotidiano dello studio.</p>
        </div>
      </aside>

      <section className="medora-main">
        <header className="medora-header">
          <div className="header-breadcrumb"><span>Medora</span>{activeTool && <><i>/</i><b>{activeTool.title}</b></>}</div>
          <div className="header-status"><span className="status-dot" /> Area professionale</div>
        </header>

        {section === "home" && (
          <div className="medora-content home-content">
            <div className="hero-copy">
              <div className="eyebrow"><span /> IL TUO SPAZIO DI LAVORO</div>
              <h1>La parte più semplice<br />del lavoro in studio.</h1>
              <p>Strumenti intelligenti per documenti, pratiche e comunicazioni sanitarie. Tutto in un unico spazio, senza complicazioni.</p>
            </div>

            <div className="tools-heading">
              <div><span className="eyebrow-small">I TUOI STRUMENTI</span><h2>Da dove vuoi iniziare?</h2></div>
              <span className="tools-count">03 strumenti</span>
            </div>
            <div className="medora-tools">
              {tools.map((tool, index) => (
                <button className="medora-tool-card" key={tool.id} onClick={() => setSection(tool.id)}>
                  <div className="tool-card-top"><span className={"tool-symbol symbol-" + index}>{tool.icon}</span><span className="tool-number">{tool.number}</span></div>
                  <div className="tool-card-copy"><h3>{tool.title}</h3><p>{tool.description}</p></div>
                  <span className="tool-open">Apri strumento <b>↗</b></span>
                </button>
              ))}
            </div>
            <div className="medora-note"><span>✳</span><p><b>Un solo spazio. Meno passaggi.</b><br />Apri uno strumento e concentrati su quello che devi fare.</p></div>
          </div>
        )}

        {section === "documents" && (
          <div className="medora-content tool-content">
            <button className="back-link" onClick={() => setSection("home")}>← Tutti gli strumenti</button>
            <div className="tool-intro"><span className="eyebrow-small">01 · DOCUMENTI</span><h1>Documenti AI</h1><p>Carica un documento per lavorare sui suoi contenuti.</p></div>
            <div className="work-panel">
              <div className="panel-title"><div><h2>Il tuo documento</h2><p>Seleziona un file dal tuo dispositivo.</p></div><span className="panel-icon">▤</span></div>
              <input ref={fileRef} className="hidden-input" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg" onChange={(event) => chooseFile(event.target.files?.[0], "document")} />
              {!document ? (
                <button className="upload-area" onClick={() => fileRef.current?.click()}>
                  <span className="upload-icon">↑</span><b>Carica un documento</b><span>Scegli un file PDF, Word, Excel o un'immagine</span><small>Massimo 20 MB</small>
                </button>
              ) : (
                <div className="selected-file"><span className="file-type">{document.name.split(".").pop()?.toUpperCase().slice(0, 4) || "FILE"}</span><div><b>{document.name}</b><small>{(document.size / 1024 / 1024).toFixed(2)} MB · Selezionato su questo dispositivo</small></div><button onClick={() => { setDocument(null); if (fileRef.current) fileRef.current.value = ""; }} aria-label="Rimuovi documento">×</button></div>
              )}
              <p className="privacy-note">Il file è stato selezionato nel browser. L'analisi AI sarà disponibile quando il servizio documentale sarà collegato.</p>
            </div>
          </div>
        )}

        {section === "practices" && (
          <div className="medora-content tool-content">
            <button className="back-link" onClick={() => setSection("home")}>← Tutti gli strumenti</button>
            <div className="tool-intro"><span className="eyebrow-small">02 · VERIFICA</span><h1>Controllo pratiche</h1><p>Prepara una pratica da controllare, senza inserire dati manualmente.</p></div>
            <div className="work-panel">
              <div className="panel-title"><div><h2>Carica la pratica</h2><p>Seleziona il documento o il fascicolo da verificare.</p></div><span className="panel-icon">✓</span></div>
              <input ref={practiceRef} className="hidden-input" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg" onChange={(event) => chooseFile(event.target.files?.[0], "practice")} />
              {!practice ? (
                <button className="upload-area" onClick={() => practiceRef.current?.click()}>
                  <span className="upload-icon">↑</span><b>Carica una pratica</b><span>Scegli il documento da sottoporre a controllo</span><small>PDF, Word, Excel o immagini</small>
                </button>
              ) : (
                <div className="selected-file"><span className="file-type">FILE</span><div><b>{practice.name}</b><small>{(practice.size / 1024 / 1024).toFixed(2)} MB · Selezionato su questo dispositivo</small></div><button onClick={() => { setPractice(null); if (practiceRef.current) practiceRef.current.value = ""; }} aria-label="Rimuovi pratica">×</button></div>
              )}
              <p className="privacy-note">Il controllo automatico non è ancora collegato: non verranno mostrati esiti o verifiche inventati.</p>
            </div>
          </div>
        )}

        {section === "translate" && (
          <div className="medora-content tool-content">
            <button className="back-link" onClick={() => setSection("home")}>← Tutti gli strumenti</button>
            <div className="tool-intro"><span className="eyebrow-small">03 · COMUNICAZIONE</span><h1>Traduttore sanitario</h1><p>Prepara il testo che vuoi rendere comprensibile al paziente.</p></div>
            <div className="work-panel translate-panel">
              <div className="panel-title"><div><h2>Testo da tradurre</h2><p>Inserisci le indicazioni o il messaggio.</p></div><span className="panel-icon">文</span></div>
              <textarea value={text} onChange={(event) => setText(event.target.value)} placeholder="Scrivi o incolla qui il testo sanitario…" rows={7} />
              <div className="translate-controls"><label>Lingua di destinazione<select value={language} onChange={(event) => setLanguage(event.target.value)}><option>Inglese</option><option>Francese</option><option>Spagnolo</option><option>Arabo</option><option>Rumeno</option><option>Cinese</option><option>Italiano</option></select></label><label className="simple-language"><input type="checkbox" /> Usa un linguaggio più semplice</label></div>
              <div className="translation-empty"><span>文</span><div><b>La traduzione apparirà qui</b><p>Il servizio di traduzione non è ancora collegato. Nessun testo verrà tradotto o mostrato come risultato senza elaborazione reale.</p></div></div>
              <div className="qr-footnote"><b>Condivisione con QR Paziente</b><span>Il QR verrà creato solo quando traduzione e condivisione sicura saranno operative.</span></div>
            </div>
          </div>
        )}
        <footer className="medora-footer">Medora <span>Strumenti per il lavoro sanitario</span></footer>
      </section>
    </main>
  );
}
