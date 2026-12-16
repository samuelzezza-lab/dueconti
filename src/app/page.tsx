"use client";

import { useRef, useState } from "react";
import "./clinic-demo.css";
import ProfessionalTools from "./professional-tools";

type Section = "home" | "documents" | "practices" | "translate" | "agenda" | "account";
type TranslateInputMode = "photo" | "file";
const tools = [
  { id: "documents" as const, title: "Documenti AI", description: "Carica un documento e scegli cosa vuoi fare.", icon: "▤", color: "blue" },
  { id: "practices" as const, title: "Controllo pratiche", description: "Controlla i documenti con una lista semplice.", icon: "✓", color: "green" },
  { id: "translate" as const, title: "Traduttore sanitario", description: "Prepara un testo nella lingua del paziente.", icon: "文", color: "purple" },
];
const agendaOptions = [
  { id: "google", name: "Google Calendar", detail: "Collega il calendario Google", icon: "G" },
  { id: "outlook", name: "Microsoft Outlook", detail: "Collega il calendario Microsoft", icon: "O" },
  { id: "giponext", name: "GipoNext", detail: "Collega l’agenda GipoNext", icon: "G" },
  { id: "alfadocs", name: "AlfaDocs", detail: "Collega l’agenda AlfaDocs", icon: "A" },
];

export default function HomePage() {
  const [section, setSection] = useState<Section>("home");
  const [document, setDocument] = useState<File | null>(null);
  const [practice, setPractice] = useState<File | null>(null);
  const [translateInputMode, setTranslateInputMode] = useState<TranslateInputMode>("photo");
  const [translateFile, setTranslateFile] = useState<File | null>(null);
  const [translateFileError, setTranslateFileError] = useState("");
  const translateFileRef = useRef<HTMLInputElement>(null);
  const translatePhotoRef = useRef<HTMLInputElement>(null);
  const [language, setLanguage] = useState("Inglese");
  const [simple, setSimple] = useState(false);
  const [agendaChoice, setAgendaChoice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const practiceRef = useRef<HTMLInputElement>(null);
  const activeTool = tools.find((tool) => tool.id === section);

  function chooseTranslateFile(file: File | undefined) {
    setTranslateFileError("");
    if (!file) return;
    const allowed = [".pdf", ".doc", ".docx", ".txt", ".rtf", ".odt", ".xls", ".xlsx", ".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".avif", ".tif", ".tiff"];
    const lowerName = file.name.toLowerCase();
    if (!allowed.some((extension) => lowerName.endsWith(extension))) {
      setTranslateFile(null);
      setTranslateFileError("Questo formato non è supportato. Scegli un PDF, un documento o una foto comune del telefono.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setTranslateFile(null);
      setTranslateFileError("Il file supera il limite di 15 MB. Scegli un file più leggero.");
      return;
    }
    setTranslateFile(file);
  }

  function chooseFile(file: File | undefined, target: "document" | "practice") {
    if (!file) return;
    if (target === "document") setDocument(file);
    else setPractice(file);
  }

  return (
    <main className="medora-app">
      <aside className="medora-sidebar">
        <button className="medora-brand" onClick={() => setSection("home")} aria-label="Vai alla pagina iniziale">
          <span className="medora-logo">+</span><span className="medora-brand-name">medora</span>
        </button>
        <div className="sidebar-label">MENU</div>
        <nav className="medora-nav" aria-label="Menu principale">
          <button className={section === "home" ? "selected" : ""} onClick={() => setSection("home")}><span>⌂</span> Inizio</button>
          <div className="nav-separator">STRUMENTI</div>
          {tools.map((tool) => <button key={tool.id} className={section === tool.id ? "selected" : ""} onClick={() => setSection(tool.id)}><span>{tool.icon}</span>{tool.title}</button>)}
          <div className="nav-separator">IL TUO STUDIO</div>
          <button className={section === "agenda" ? "selected" : ""} onClick={() => setSection("agenda")}><span>▦</span> La mia agenda</button>
          <button className={section === "account" ? "selected" : ""} onClick={() => setSection("account")}><span>○</span> Area personale</button>
        </nav>
        <div className="sidebar-bottom"><div className="sidebar-help-icon">?</div><p>Non sei pratico con il computer? Medora è pensato per essere semplice, passo dopo passo.</p></div>
      </aside>

      <section className="medora-main">
        <header className="medora-header">
          <div className="header-breadcrumb"><span>Medora</span>{activeTool && <><i>/</i><b>{activeTool.title}</b></>}{section === "agenda" && <><i>/</i><b>La mia agenda</b></>}{section === "account" && <><i>/</i><b>Area personale</b></>}</div>
          <div className="header-status"><span className="status-dot" /> Spazio dello studio</div>
        </header>

        {section === "home" && <div className="medora-content home-content">
          <div className="hero-copy">
            <div className="eyebrow"><span /> BENVENUTO IN MEDORA</div>
            <h1>Cosa vuoi fare oggi?</h1>
            <p>Scegli un’attività. Medora ti guiderà passo dopo passo, con indicazioni semplici e chiare.</p>
          </div>
          <div className="tools-heading"><div><h2>Scegli un’attività</h2></div></div>
          <div className="medora-tools">{tools.map((tool) => <button className="medora-tool-card" key={tool.id} onClick={() => setSection(tool.id)}><div className="tool-card-top"><span className={"tool-symbol symbol-" + tool.color}>{tool.icon}</span><span className="tool-arrow">↗</span></div><div className="tool-card-copy"><h3>{tool.title}</h3><p>{tool.description}</p></div><span className="tool-open">Apri <b>→</b></span></button>)}</div>
          <div className="home-bottom-grid">
            <button className="home-shortcut" onClick={() => setSection("agenda")}><span className="shortcut-icon">▦</span><span><b>Apri la tua agenda</b><small>Gestisci gli appuntamenti dello studio.</small></span><strong>→</strong></button>
            <button className="home-shortcut" onClick={() => setSection("account")}><span className="shortcut-icon account-shortcut">○</span><span><b>La tua area personale</b><small>Il tuo profilo e le impostazioni dello studio.</small></span><strong>→</strong></button>
          </div>
          <div className="medora-note"><span>i</span><p><b>Prima di iniziare</b><br />Questa è una versione di presentazione. Non inserire nomi, documenti o informazioni sanitarie reali.</p></div>
        </div>}

        {(section === "documents" || section === "practices") && <ProfessionalTools mode={section} />}

        {section === "translate" && <div className="medora-content tool-content">
          <button className="back-link" onClick={() => setSection("home")}>← Torna all'inizio</button>
          <div className="tool-intro"><span className="eyebrow-small">STRUMENTO 3 DI 3</span><h1>Traduttore sanitario</h1><p>Prepara un testo che il paziente possa capire nella propria lingua.</p></div>
          <div className="work-panel translate-panel">
            <div className="panel-title"><div><h2>1. Come vuoi caricare il contenuto?</h2><p>Scegli una sola opzione: una foto del documento oppure un file dal computer.</p></div><span className="panel-icon">文</span></div>
            <div className="pro-privacy-notice" role="note"><b>Versione dimostrativa: usa solo esempi fittizi</b><p>Non inserire dati reali di pazienti o referti. Il file resta nel browser: non viene inviato a Medora e la traduzione non è ancora attiva.</p></div>
            <div className="translate-input-choices translate-upload-choices" role="group" aria-label="Scegli cosa caricare">
              <button type="button" className={translateInputMode === "photo" ? "active" : ""} onClick={() => setTranslateInputMode("photo")}><span className="choice-symbol">▧</span><span><b>Carica una foto</b><small>Fotografa o scegli un'immagine</small></span></button>
              <button type="button" className={translateInputMode === "file" ? "active" : ""} onClick={() => setTranslateInputMode("file")}><span className="choice-symbol">▤</span><span><b>Inserisci un file</b><small>Scegli un PDF o un documento</small></span></button>
            </div>
            <div className="translate-file-area">
              {translateInputMode === "photo" ? (
                <>
                  <input ref={translatePhotoRef} className="hidden-input" type="file" accept="image/*,.heic,.heif,.avif,.tif,.tiff" capture="environment" onChange={(event) => chooseTranslateFile(event.target.files?.[0])} />
                  <button type="button" className="translate-file-picker" onClick={() => translatePhotoRef.current?.click()}>
                    <span className="upload-icon">＋</span><b>Seleziona o scatta una foto</b><span>Usa una foto già presente oppure scatta la foto del documento</span><small>JPG, PNG, HEIC/HEIF, WebP, AVIF o TIFF</small>
                  </button>
                </>
              ) : (
                <>
                  <input ref={translateFileRef} className="hidden-input" type="file" accept=".pdf,.doc,.docx,.txt,.rtf,.odt,.xls,.xlsx,.jpg,.jpeg,.png,.webp,.heic,.heif,.avif,.tif,.tiff" onChange={(event) => chooseTranslateFile(event.target.files?.[0])} />
                  <button type="button" className="translate-file-picker" onClick={() => translateFileRef.current?.click()}>
                    <span className="upload-icon">↑</span><b>Scegli un file dal computer</b><span>Apri il documento che vuoi tradurre</span><small>PDF, Word, Excel o TXT</small>
                  </button>
                </>
              )}
              {translateFileError && <p className="pro-error" role="alert">{translateFileError}</p>}
              {translateFile && (
                <div className="selected-file"><span className="file-type">{translateInputMode === "photo" ? "FOTO" : "FILE"}</span><div><b>{translateFile.name}</b><small>Selezionato · {(translateFile.size / 1024 / 1024).toFixed(2)} MB</small></div><button type="button" onClick={() => {setTranslateFile(null); if (translateFileRef.current) translateFileRef.current.value = ""; if (translatePhotoRef.current) translatePhotoRef.current.value = "";}} aria-label="Rimuovi contenuto">×</button></div>
              )}
            </div>
            <div className="translate-controls"><label>2. Scegli la lingua<select value={language} onChange={(event) => setLanguage(event.target.value)}>{["Italiano","Inglese","Francese","Spagnolo","Tedesco","Portoghese","Rumeno","Albanese","Arabo","Cinese (semplificato)","Russo","Ucraino","Polacco","Bengalese","Hindi","Urdu","Punjabi","Turco","Olandese","Greco","Serbo","Croato","Bulgaro","Ungherese","Ceco","Slovacco","Svedese","Giapponese","Filippino","Persiano"].map((item) => <option key={item}>{item}</option>)}</select></label><label className="simple-language"><input type="checkbox" checked={simple} onChange={(event) => setSimple(event.target.checked)} /> Usa parole più semplici</label></div>
            <div className="coming-note"><b>3. Rivedi prima di condividere</b><p>Prima di inviare qualcosa al paziente, il medico controlla e approva il testo tradotto. La traduzione effettiva non è ancora collegata in questa versione dimostrativa.</p></div>
            <section className="qr-delivery-explainer" aria-labelledby="qr-delivery-title">
              <div className="qr-delivery-heading">
                <span className="qr-delivery-symbol" aria-hidden="true">QR</span>
                <div><h3 id="qr-delivery-title">Condividi con un QR sicuro</h3><p>Il paziente apre il messaggio dal proprio telefono. Non deve installare un'app.</p></div>
              </div>
              <ol className="qr-delivery-steps">
                <li><b>Il medico prepara il messaggio</b><span>Sceglie la lingua del paziente, controlla il testo e lo approva prima di creare il QR.</span></li>
                <li><b>Il paziente inquadra il codice</b><span>Con la fotocamera apre il messaggio già pronto nella lingua scelta dal medico. Non deve selezionare la lingua.</span></li>
                <li><b>Conferma e salva il messaggio</b><span>Tocca “Ho ricevuto il messaggio”. Il QR si disattiva e scompare dallo schermo dello studio. Il paziente può leggere il testo e scaricarne una copia sul telefono.</span></li>
              </ol>
              <p className="qr-delivery-privacy">Il QR contiene solo un codice casuale: non mostra nome, codice fiscale o diagnosi del paziente. Il messaggio non resta online per sempre: il paziente può salvarne una copia sul proprio dispositivo.</p>
              <p className="qr-delivery-demo">La generazione del QR e la pagina paziente saranno attivate dopo il collegamento del backend sicuro. In questa demo non viene creato alcun QR reale.</p>
            </section>
          </div>
        </div>}

        {section === "agenda" && <div className="medora-content tool-content">
          <button className="back-link" onClick={() => setSection("home")}>← Torna all'inizio</button>
          <div className="tool-intro"><span className="eyebrow-small">IL TUO STUDIO</span><h1>La tua agenda</h1><p>La tua agenda sarà il punto unico per gli appuntamenti. Potrai collegare anche Google Calendar, Outlook, GipoNext o AlfaDocs.</p></div>
          <div className="work-panel agenda-panel">
            <div className="panel-title"><div><h2>La tua agenda Medora</h2><p>Un calendario unico per creare e gestire gli appuntamenti dello studio.</p></div><span className="panel-icon">▦</span></div>
            <div className="agenda-core"><b>Agenda interna Medora</b><p>Un calendario semplice per appuntamenti e collaboratori. Potrai vedere la giornata, la settimana o il mese.</p><span>La gestione appuntamenti è in fase di realizzazione.</span></div><div className="agenda-options">{agendaOptions.map(option => <button key={option.id} className={"agenda-option "+(agendaChoice===option.id?"chosen":"")} onClick={()=>setAgendaChoice(option.id)}><span className={"agenda-provider provider-"+option.id}>{option.icon}</span><span><b>{option.name}</b><small>{option.detail}</small></span><span className="option-arrow">{agendaChoice===option.id?"✓":"→"}</span></button>)}</div>
            {agendaChoice && <div className="agenda-explain"><b>Hai scelto {agendaOptions.find(x=>x.id===agendaChoice)?.name}.</b><p>Il collegamento non è ancora attivo. Quando sarà disponibile, ti guideremo: autorizzi il servizio, scegli il calendario e confermi. Non dovrai comunicare a Medora la password.</p><span>Stato: collegamento da attivare</span></div>}
            <div className="privacy-strip"><span>🔒</span><p><b>Decidi tu cosa collegare.</b><br />La sincronizzazione sarà facoltativa e revocabile. Nei calendari esterni e nelle notifiche non dovranno comparire diagnosi o dettagli clinici.</p></div>
          </div>
          <div className="agenda-next"><b>Non trovi il tuo calendario?</b><p>Durante la prova puoi dirci quale programma usi: verificheremo se è possibile collegarlo.</p></div>
        </div>}

        {section === "account" && <div className="medora-content tool-content">
          <button className="back-link" onClick={() => setSection("home")}>← Torna all'inizio</button>
          <div className="tool-intro"><span className="eyebrow-small">IL TUO STUDIO</span><h1>Area personale</h1><p>Un unico posto per il tuo profilo, lo studio e i collegamenti.</p></div>
          <div className="account-grid">
            <div className="account-card"><span className="account-card-icon">○</span><h2>Il tuo profilo</h2><p>Nome, email e preferenze personali.</p><span className="account-status">Da configurare</span></div>
            <div className="account-card"><span className="account-card-icon">⌂</span><h2>Il tuo studio</h2><p>Informazioni dello studio e persone autorizzate.</p><span className="account-status">Da configurare</span></div>
            <div className="account-card"><span className="account-card-icon">▦</span><h2>Agenda e collegamenti</h2><p>Gestisci i calendari che scegli di collegare.</p><button className="account-link" onClick={()=>setSection("agenda")}>Vai alle agende →</button></div>
            <div className="account-card"><span className="account-card-icon">♧</span><h2>Privacy e sicurezza</h2><p>Requisiti, protezione dei dati e documentazione.</p><a className="account-link" href="/privacy">Apri centro privacy →</a></div>
          </div>
          <div className="account-preview-note"><b>Area personale in preparazione</b><p>Questa schermata mostra come sarà organizzato il tuo spazio. La creazione dell'account e il salvataggio dei dati personali non sono ancora attivi. Per questa prova non usare dati reali di pazienti.</p></div>
        </div>}

        <footer className="medora-footer">Medora <span>Strumenti semplici per il lavoro sanitario</span> <a href="/privacy">Privacy e sicurezza</a></footer>
      </section>
    </main>
  );
}
