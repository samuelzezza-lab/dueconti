"use client";

import { useRef, useState } from "react";
import "./clinic-demo.css";

type Section = "home" | "documents" | "practices" | "translate" | "agenda" | "account";
type TranslateInputMode = "photo" | "file";
const tools = [
  { id: "documents" as const, title: "Documenti AI", description: "Apri un documento. Fai una domanda. Ottieni aiuto per capirlo.", icon: "▤", color: "blue" },
  { id: "practices" as const, title: "Controllo pratiche", description: "Verifica che una pratica sia completa e individua cosa manca.", icon: "✓", color: "green" },
  { id: "translate" as const, title: "Traduttore sanitario", description: "Prepara testi più chiari e traducili nella lingua del paziente.", icon: "文", color: "purple" },
];
const agendaOptions = [
  { id: "google", name: "Google Calendar", detail: "Se usi il calendario Google", icon: "G" },
  { id: "outlook", name: "Microsoft Outlook", detail: "Se usi Outlook o Microsoft 365", icon: "O" },
  { id: "other", name: "Un'altra agenda", detail: "Valutiamo il collegamento con il tuo gestionale", icon: "＋" },
];

export default function HomePage() {
  const [section, setSection] = useState<Section>("home");
  const [document, setDocument] = useState<File | null>(null);
  const [practice, setPractice] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [translateInputMode, setTranslateInputMode] = useState<TranslateInputMode>("photo");
  const [translateFile, setTranslateFile] = useState<File | null>(null);
  const translateFileRef = useRef<HTMLInputElement>(null);
  const translatePhotoRef = useRef<HTMLInputElement>(null);
  const [language, setLanguage] = useState("Inglese");
  const [simple, setSimple] = useState(false);
  const [agendaChoice, setAgendaChoice] = useState("");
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
            <h1>L’assistente digitale per il tuo studio sanitario.</h1>
            <p>Medora è pensato per medici, fisioterapisti e professionisti della salute: ti aiuta con documenti, pratiche, traduzioni e agenda, in un unico spazio semplice da usare.</p>
          </div>
          <div className="tools-heading"><div><h2>Gli strumenti per il lavoro in studio</h2></div></div>
          <div className="medora-tools">{tools.map((tool) => <button className="medora-tool-card" key={tool.id} onClick={() => setSection(tool.id)}><div className="tool-card-top"><span className={"tool-symbol symbol-" + tool.color}>{tool.icon}</span><span className="tool-arrow">↗</span></div><div className="tool-card-copy"><h3>{tool.title}</h3><p>{tool.description}</p></div><span className="tool-open">Apri <b>→</b></span></button>)}</div>
          <div className="home-bottom-grid">
            <button className="home-shortcut" onClick={() => setSection("agenda")}><span className="shortcut-icon">▦</span><span><b>Collega la tua agenda</b><small>Scopri come usare il calendario che hai già.</small></span><strong>→</strong></button>
            <button className="home-shortcut" onClick={() => setSection("account")}><span className="shortcut-icon account-shortcut">○</span><span><b>La tua area personale</b><small>Il tuo profilo e le impostazioni dello studio.</small></span><strong>→</strong></button>
          </div>
          <div className="medora-note"><span>i</span><p><b>Prima di iniziare</b><br />Questa è una versione di presentazione. Non inserire nomi, documenti o informazioni sanitarie reali.</p></div>
        </div>}

        {section === "documents" && <div className="medora-content tool-content">
          <button className="back-link" onClick={() => setSection("home")}>← Torna all'inizio</button>
          <div className="tool-intro"><span className="eyebrow-small">STRUMENTO 1 DI 3</span><h1>Documenti AI</h1><p>Hai un documento da leggere? Comincia da qui.</p></div>
          <div className="work-panel">
            <div className="panel-title"><div><h2>1. Scegli il documento</h2><p>Caricalo dal computer. È sufficiente premere il pulsante qui sotto.</p></div><span className="panel-icon">▤</span></div>
            <input ref={fileRef} className="hidden-input" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg" onChange={(event) => chooseFile(event.target.files?.[0], "document")} />
            {!document ? <button className="upload-area" onClick={() => fileRef.current?.click()}><span className="upload-icon">↑</span><b>Scegli un documento</b><span>Premi qui e seleziona il file dal tuo computer</span><small>PDF, Word, Excel o immagine</small></button> : <div className="selected-file"><span className="file-type">FILE</span><div><b>{document.name}</b><small>File selezionato · {(document.size / 1024 / 1024).toFixed(2)} MB</small></div><button onClick={() => {setDocument(null); if(fileRef.current) fileRef.current.value="";}} aria-label="Rimuovi file">×</button></div>}
            <div className="coming-note"><b>Il passo successivo</b><p>Quando l'analisi AI sarà attiva, potrai chiedere al documento di spiegarti un punto, riassumerlo o aiutarti a preparare un testo.</p></div>
          </div>
        </div>}

        {section === "practices" && <div className="medora-content tool-content">
          <button className="back-link" onClick={() => setSection("home")}>← Torna all'inizio</button>
          <div className="tool-intro"><span className="eyebrow-small">STRUMENTO 2 DI 3</span><h1>Controllo pratiche</h1><p>Vuoi controllare che una pratica sia completa? Carica i documenti.</p></div>
          <div className="work-panel">
            <div className="panel-title"><div><h2>1. Scegli i documenti</h2><p>Puoi selezionare il file della pratica da controllare.</p></div><span className="panel-icon">✓</span></div>
            <input ref={practiceRef} className="hidden-input" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg" onChange={(event) => chooseFile(event.target.files?.[0], "practice")} />
            {!practice ? <button className="upload-area" onClick={() => practiceRef.current?.click()}><span className="upload-icon">↑</span><b>Scegli i documenti della pratica</b><span>Premi qui e seleziona il file dal tuo computer</span><small>PDF, Word, Excel o immagini</small></button> : <div className="selected-file"><span className="file-type">FILE</span><div><b>{practice.name}</b><small>File selezionato · {(practice.size / 1024 / 1024).toFixed(2)} MB</small></div><button onClick={() => {setPractice(null); if(practiceRef.current) practiceRef.current.value="";}} aria-label="Rimuovi file">×</button></div>}
            <div className="coming-note"><b>Cosa farà Medora</b><p>Quando il controllo sarà attivo, ti aiuterà a individuare documenti mancanti, campi non compilati e possibili incongruenze. Le verifiche andranno sempre confermate da te.</p></div>
          </div>
        </div>}

        {section === "translate" && <div className="medora-content tool-content">
          <button className="back-link" onClick={() => setSection("home")}>← Torna all'inizio</button>
          <div className="tool-intro"><span className="eyebrow-small">STRUMENTO 3 DI 3</span><h1>Traduttore sanitario</h1><p>Prepara un testo che il paziente possa capire nella propria lingua.</p></div>
          <div className="work-panel translate-panel">
            <div className="panel-title"><div><h2>1. Come vuoi caricare il contenuto?</h2><p>Scegli una sola opzione: una foto del documento oppure un file dal computer.</p></div><span className="panel-icon">文</span></div>
            <div className="translate-input-choices translate-upload-choices" role="group" aria-label="Scegli cosa caricare">
              <button type="button" className={translateInputMode === "photo" ? "active" : ""} onClick={() => setTranslateInputMode("photo")}><span className="choice-symbol">▧</span><span><b>Carica una foto</b><small>Fotografa o scegli un'immagine</small></span></button>
              <button type="button" className={translateInputMode === "file" ? "active" : ""} onClick={() => setTranslateInputMode("file")}><span className="choice-symbol">▤</span><span><b>Inserisci un file</b><small>Scegli un PDF o un documento</small></span></button>
            </div>
            <div className="translate-file-area">
              {translateInputMode === "photo" ? (
                <>
                  <input ref={translatePhotoRef} className="hidden-input" type="file" accept="image/*" capture="environment" onChange={(event) => setTranslateFile(event.target.files?.[0] ?? null)} />
                  <button type="button" className="translate-file-picker" onClick={() => translatePhotoRef.current?.click()}>
                    <span className="upload-icon">＋</span><b>Seleziona o scatta una foto</b><span>Usa una foto già presente oppure scatta la foto del documento</span><small>JPG, PNG o HEIC</small>
                  </button>
                </>
              ) : (
                <>
                  <input ref={translateFileRef} className="hidden-input" type="file" accept=".pdf,.doc,.docx,.txt,.rtf,.odt,.xls,.xlsx" onChange={(event) => setTranslateFile(event.target.files?.[0] ?? null)} />
                  <button type="button" className="translate-file-picker" onClick={() => translateFileRef.current?.click()}>
                    <span className="upload-icon">↑</span><b>Scegli un file dal computer</b><span>Apri il documento che vuoi tradurre</span><small>PDF, Word, Excel o TXT</small>
                  </button>
                </>
              )}
              {translateFile && (
                <div className="selected-file"><span className="file-type">{translateInputMode === "photo" ? "FOTO" : "FILE"}</span><div><b>{translateFile.name}</b><small>Selezionato · {(translateFile.size / 1024 / 1024).toFixed(2)} MB</small></div><button type="button" onClick={() => {setTranslateFile(null); if (translateFileRef.current) translateFileRef.current.value = ""; if (translatePhotoRef.current) translatePhotoRef.current.value = "";}} aria-label="Rimuovi contenuto">×</button></div>
              )}
            </div>
            <div className="translate-controls"><label>2. Scegli la lingua<select value={language} onChange={(event) => setLanguage(event.target.value)}>{["Italiano","Inglese","Francese","Spagnolo","Tedesco","Portoghese","Rumeno","Albanese","Arabo","Cinese (semplificato)","Russo","Ucraino","Polacco","Bengalese","Hindi","Urdu","Punjabi","Turco","Olandese","Greco","Serbo","Croato","Bulgaro","Ungherese","Ceco","Slovacco","Svedese","Giapponese","Filippino","Persiano"].map((item) => <option key={item}>{item}</option>)}</select></label><label className="simple-language"><input type="checkbox" checked={simple} onChange={(event) => setSimple(event.target.checked)} /> Usa parole più semplici</label></div>
            <div className="coming-note"><b>3. Rivedi prima di condividere</b><p>Potrai controllare la traduzione prima di condividerla con il paziente. In questa versione la selezione del testo o del file è dimostrativa: la traduzione effettiva non è ancora collegata.</p></div>
          </div>
        </div>}

        {section === "agenda" && <div className="medora-content tool-content">
          <button className="back-link" onClick={() => setSection("home")}>← Torna all'inizio</button>
          <div className="tool-intro"><span className="eyebrow-small">IL TUO STUDIO</span><h1>La tua agenda</h1><p>Gestisci gli appuntamenti direttamente in Medora. La sincronizzazione con Google Calendar e Outlook sarà facoltativa.</p></div>
          <div className="work-panel agenda-panel">
            <div className="panel-title"><div><h2>La tua agenda Medora</h2><p>Un calendario unico per creare e gestire gli appuntamenti dello studio.</p></div><span className="panel-icon">▦</span></div>
            <div className="agenda-core"><b>Gestione interna degli appuntamenti</b><p>Creazione, modifica e cancellazione; viste giornaliera, settimanale e mensile; orari, durata e gestione dei collaboratori.</p><span>Funzione da realizzare</span></div><div className="agenda-options">{agendaOptions.map(option => <button key={option.id} className={"agenda-option "+(agendaChoice===option.id?"chosen":"")} onClick={()=>setAgendaChoice(option.id)}><span className={"agenda-provider provider-"+option.id}>{option.icon}</span><span><b>{option.name}</b><small>{option.detail}</small></span><span className="option-arrow">{agendaChoice===option.id?"✓":"→"}</span></button>)}</div>
            {agendaChoice && <div className="agenda-explain"><b>Hai scelto {agendaOptions.find(x=>x.id===agendaChoice)?.name}.</b><p>Il collegamento non è ancora attivo in questa versione. Quando sarà pronto, ti guideremo con pochi passaggi: autorizzi l'accesso, scegli il calendario e controlli quali informazioni condividere. Non dovrai comunicare a Medora la password della tua agenda.</p><span>Stato: collegamento da attivare</span></div>}
            <div className="privacy-strip"><span>🔒</span><p><b>Decidi tu cosa collegare.</b><br />La sincronizzazione sarà facoltativa e revocabile. Nei calendari esterni e nelle notifiche non dovranno comparire diagnosi o dettagli clinici.</p></div>
          </div>
          <div className="agenda-next"><b>Usi un programma diverso?</b><p>Scrivici il nome del gestionale durante la prova: verificheremo se è possibile collegarlo.</p></div>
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
