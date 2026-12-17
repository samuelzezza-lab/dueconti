"use client";

import { useEffect, useRef, useState } from "react";
import "./clinic-demo.css";
import "./sanita360-skin.css";
import ProfessionalTools from "./professional-tools";
import MedoraAccount from "./medora-account";
import MedoraAgenda from "./medora-agenda";
import MedoraAiPanel from "./medora-ai-panel";
import MedoraQrDelivery from "./medora-qr-delivery";
import { medoraSupabase } from "@/lib/medora-client";

type Section = "home" | "documents" | "practices" | "translate" | "agenda" | "account";
type TranslateInputMode = "photo" | "file";
const tools = [
  { id: "documents" as const, title: "Documenti AI", description: "5 strumenti per relazioni, riepiloghi, lettere e fogli per i pazienti.", icon: "▤", color: "blue" },
  { id: "practices" as const, title: "Controllo pratiche", description: "5 controlli per rimborsi, cartelle, prescrizioni, FSE e scadenze.", icon: "✓", color: "blue" },
  { id: "translate" as const, title: "Traduttore sanitario", description: "Prepara un testo nella lingua del paziente.", icon: "文", color: "blue" },
];
const ICONS: Record<string, string> = {
  home: "M3 11 12 3l9 8M5.5 9.5V20h13V9.5M10 20v-6h4v6",
  docs: "M6 3h8l4 4v14H6zM14 3v5h4M9 13h6M9 17h6",
  prat: "M6 4h12v17H6zM9 2.5h6V6H9zM9 13.5l2.2 2.2 4.3-4.7",
  trad: "M4 5h10M9 3v2M6 5c1 4 3.5 7 7 8M12 5c-1 4-3.5 7-8 8M13 21l4-10 4 10M14.5 17.5h5",
  agen: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17.5h2",
  priv: "M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6zM9 12l2.2 2.2L15.5 10",
  acc: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 21c1-4 4-6 7.5-6s6.5 2 7.5 6",
};
function Icon({ name }: { name: string }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>;
}
const translationLanguageCodes: Record<string, string> = {
  Italiano: "it", Inglese: "en", Francese: "fr", Spagnolo: "es", Tedesco: "de",
  Portoghese: "pt", Rumeno: "ro", Albanese: "sq", Arabo: "ar", "Cinese (semplificato)": "zh",
  Russo: "ru", Ucraino: "uk", Polacco: "pl", Bengalese: "bn", Hindi: "hi", Urdu: "ur",
  Punjabi: "pa", Turco: "tr", Olandese: "nl", Greco: "el", Serbo: "sr", Croato: "hr",
  Bulgaro: "bg", Ungherese: "hu", Ceco: "cs", Slovacco: "sk", Svedese: "sv",
  Giapponese: "ja", Filippino: "tl", Persiano: "fa",
};

export default function HomePage() {
  const [section, setSection] = useState<Section>("home");
  const [chatInput, setChatInput] = useState("");
  const [document, setDocument] = useState<File | null>(null);
  const [practice, setPractice] = useState<File | null>(null);
  const [translateInputMode, setTranslateInputMode] = useState<TranslateInputMode>("photo");
  const [translateFile, setTranslateFile] = useState<File | null>(null);
  const [translateFileError, setTranslateFileError] = useState("");
  const [translateDocumentId, setTranslateDocumentId] = useState<string | null>(null);
  const [translateUploadAvailable, setTranslateUploadAvailable] = useState(false);
  const [translateUploading, setTranslateUploading] = useState(false);
  const [translateUploadStatus, setTranslateUploadStatus] = useState("");
  const translateFileRef = useRef<HTMLInputElement>(null);
  const translatePhotoRef = useRef<HTMLInputElement>(null);
  const [language, setLanguage] = useState("Inglese");
  const [simple, setSimple] = useState(false);
  const [activeOrganizationId, setActiveOrganizationId] = useState<string | null>(null);
  const [qrRefreshKey, setQrRefreshKey] = useState(0);
  const [passwordRecoveryRequested, setPasswordRecoveryRequested] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const accountFlow = params.get("account");
    if (accountFlow === "recovery" || accountFlow === "confirm") {
      setSection("account");
      if (accountFlow === "recovery") setPasswordRecoveryRequested(true);
      params.delete("account");
    }
    if (params.get("section") === "agenda") {
      setSection("agenda");
      params.delete("section");
    }
    const query = params.toString();
    window.history.replaceState(null, "", window.location.pathname + (query ? "?" + query : "") + window.location.hash);
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/medora/documents", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null) as { available?: boolean } | null;
        if (active && response.ok) setTranslateUploadAvailable(payload?.available === true);
      })
      .catch(() => { if (active) setTranslateUploadAvailable(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setTranslateDocumentId(null);
    setTranslateUploadStatus("");
  }, [activeOrganizationId]);

  const fileRef = useRef<HTMLInputElement>(null);
  const practiceRef = useRef<HTMLInputElement>(null);
  const activeTool = tools.find((tool) => tool.id === section);

  function navigateSection(next: Section) {
    setSection(next);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }

  function chooseTranslateFile(file: File | undefined) {
    setTranslateFileError("");
    setTranslateDocumentId(null);
    setTranslateUploadStatus("");
    if (!file) return;
    const allowed = [".pdf", ".txt", ".rtf", ".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".avif", ".tif", ".tiff"];
    const lowerName = file.name.toLowerCase();
    if (!allowed.some((extension) => lowerName.endsWith(extension))) {
      setTranslateFile(null);
      setTranslateFileError("Formato non supportato. Scegli PDF, TXT, RTF o una foto JPG, PNG, HEIC/HEIF, WebP, AVIF o TIFF.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setTranslateFile(null);
      setTranslateFileError("Il file supera il limite di 15 MB. Scegli un file più leggero.");
      return;
    }
    setTranslateFile(file);
  }

  async function uploadTranslateFile() {
    if (!translateFile || !activeOrganizationId || !translateUploadAvailable || translateUploading) return;
    setTranslateUploading(true);
    setTranslateFileError("");
    setTranslateUploadStatus("");
    try {
      const { data: sessionData, error: sessionError } = await medoraSupabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (sessionError || !accessToken) throw new Error("Accedi al tuo account e seleziona lo studio prima di caricare il documento.");
      const form = new FormData();
      form.set("organizationId", activeOrganizationId);
      form.set("file", translateFile, "document-upload");
      const response = await fetch("/api/medora/documents", {
        method: "POST",
        headers: { Authorization: "Bearer " + accessToken },
        body: form,
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as {
        error?: string;
        documentId?: string;
        extraction?: { pageCount?: number; method?: string };
      } | null;
      if (!response.ok || !payload?.documentId) {
        if (response.status === 401) throw new Error("La sessione è scaduta. Accedi di nuovo.");
        if (response.status === 403) throw new Error("Non hai i permessi per caricare documenti in questo studio.");
        if (response.status === 503) throw new Error("Il controllo privato dei documenti non è disponibile in questo momento.");
        throw new Error(payload?.error ?? "Caricamento o estrazione non riusciti. Verifica il file e riprova.");
      }
      setTranslateDocumentId(payload.documentId);
      const pages = payload.extraction?.pageCount ?? 1;
      setTranslateUploadStatus("Documento verificato ed estratto in area privata: " + pages + (pages === 1 ? " pagina." : " pagine.") + " Ora puoi avviare la traduzione.");
    } catch (caught) {
      setTranslateFileError(caught instanceof Error ? caught.message : "Caricamento non riuscito.");
    } finally {
      setTranslateUploading(false);
    }
  }

  function submitChat(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = chatInput.trim().toLowerCase();
    if (!message) return;
    if (/agenda|appuntament|calendario/.test(message)) navigateSection("agenda");
    else if (/pratic|rimbor|prescrizion|cartell|fse/.test(message)) navigateSection("practices");
    else if (/traduz|lingua|tradutt/.test(message)) navigateSection("translate");
    else navigateSection("documents");
    setChatInput("");
  }

  function chooseFile(file: File | undefined, target: "document" | "practice") {
    if (!file) return;
    if (target === "document") setDocument(file);
    else setPractice(file);
  }

  return (
    <main className="medora-app">
      <aside className="s360-sidebar">
        <button className="s360-brand" onClick={() => navigateSection("home")} aria-label="Sanità360, pagina iniziale">
          <span className="s360-logo" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round"><path d="M12 4v16M4 12h16" /></svg></span><span><b>Sanità360</b><small>Spazio di lavoro sanitario</small></span>
        </button>
        <nav className="s360-nav" aria-label="Strumenti Sanità360">
          <button className={section === "home" ? "active" : ""} aria-current={section === "home" ? "page" : undefined} onClick={() => navigateSection("home")}><Icon name="home" /><em>Home</em></button>
          <button className={section === "documents" ? "active" : ""} aria-current={section === "documents" ? "page" : undefined} onClick={() => navigateSection("documents")}><Icon name="docs" /><em>Documenti AI</em></button>
          <button className={section === "practices" ? "active" : ""} aria-current={section === "practices" ? "page" : undefined} onClick={() => navigateSection("practices")}><Icon name="prat" /><em>Controllo pratiche</em></button>
          <button className={section === "translate" ? "active" : ""} aria-current={section === "translate" ? "page" : undefined} onClick={() => navigateSection("translate")}><Icon name="trad" /><em>Traduttore sanitario</em></button>
          <button className={section === "agenda" ? "active" : ""} aria-current={section === "agenda" ? "page" : undefined} onClick={() => navigateSection("agenda")}><Icon name="agen" /><em>Agenda</em></button>
          <a className="s360-nav-link" href="/privacy"><Icon name="priv" /><em>Privacy e sicurezza</em></a>
          <button className={section === "account" ? "active" : ""} aria-current={section === "account" ? "page" : undefined} onClick={() => navigateSection("account")}><Icon name="acc" /><em>Il mio studio</em></button>
        </nav>
        <div className="s360-privacy"><b>Spazio protetto</b><small>Controlla sempre i contenuti prima di condividerli.</small></div>
      </aside>
      <section className="s360-main">
        <header className="s360-topbar">
          <span />
          <button className="s360-profile" onClick={() => navigateSection("account")}><span>●</span> Area professionisti <i>⌄</i></button>
        </header>
        {section === "home" && <div className="s360-chat-home cl-home">
          <div className="cl-titlerow"><h1>Benvenuto in Sanità360</h1></div>
          <section className="cl-hero"><div><h2>Il tuo spazio di lavoro sanitario, semplice e intelligente.</h2><p>Documenti, pratiche, traduzioni per i pazienti e agenda: tutto in un unico posto, con te sempre al controllo.</p></div>
            <svg className="cl-pulse" viewBox="0 0 190 70" fill="none" stroke="#5b9dff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 38h46l10-26 14 50 12-36 8 12h96" /></svg>
          </section>
          <section className="cl-box" aria-labelledby="cl-how-title"><h2 id="cl-how-title">Come funziona</h2>
            <ol className="cl-steps">
              <li><span>1</span><div><b>Accedi e scegli il tuo studio</b><p>Entra dall’Area personale: ogni studio lavora nel proprio spazio.</p></div></li>
              <li><span>2</span><div><b>Apri uno strumento</b><p>Documenti AI, Controllo pratiche, Traduttore sanitario o Agenda.</p></div></li>
              <li><span>3</span><div><b>Carica una foto o un file, oppure scrivi il testo</b><p>L’assistente prepara una bozza e ti mostra cosa manca.</p></div></li>
              <li><span>4</span><div><b>Controlla e approva</b><p>Niente arriva al paziente senza la tua approvazione. Ogni decisione resta a te.</p></div></li>
            </ol>
          </section>
          <div className="cl-cards">
            <button className="cl-card" style={{ "--c": "#3b82f6" } as React.CSSProperties} onClick={() => navigateSection("documents")}><span className="cl-ic"><Icon name="docs" /></span><h3>Documenti AI</h3><span>Analizza e riassumi i tuoi documenti</span></button>
            <button className="cl-card" style={{ "--c": "#22c58b" } as React.CSSProperties} onClick={() => navigateSection("practices")}><span className="cl-ic"><Icon name="prat" /></span><h3>Controllo pratiche</h3><span>Verifica cosa manca nelle tue pratiche</span></button>
            <button className="cl-card" style={{ "--c": "#9b6bff" } as React.CSSProperties} onClick={() => navigateSection("translate")}><span className="cl-ic"><Icon name="trad" /></span><h3>Traduttore sanitario</h3><span>Comunica in 30 lingue</span></button>
            <button className="cl-card" style={{ "--c": "#ff9a3d" } as React.CSSProperties} onClick={() => navigateSection("agenda")}><span className="cl-ic"><Icon name="agen" /></span><h3>Agenda</h3><span>Gestisci i tuoi appuntamenti</span></button>
          </div>
          <section className="cl-box cl-assist" aria-label="Assistente">
            <div className="cl-assist-head"><h2>Assistente Sanità360</h2><span>Scrivi cosa ti serve: ti apro lo strumento giusto. Le risposte AI si trovano dentro gli strumenti.</span></div>
            <div className="cl-chips">{[["documents", "Riassumi un documento"], ["practices", "Controlla una pratica"], ["translate", "Traduci un referto"], ["agenda", "Apri l’agenda"]].map(([id, label]) => <button key={id} type="button" onClick={() => navigateSection(id as Section)}>{label}</button>)}</div>
            <form className="cl-send" onSubmit={submitChat}><label htmlFor="cl-q" className="cl-sr">Scrivi la tua richiesta</label><input id="cl-q" value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder="Scrivi qui la tua richiesta…" autoComplete="off" /><button type="submit">Invia</button></form>
          </section>
          <p className="cl-note"><b>Prima di iniziare.</b> Sanità360 non è ancora pronta per trattare dati sanitari reali: finché non sono verificati tutti i requisiti tecnici e normativi, usa solo testi inventati. <a href="/privacy">Leggi privacy e sicurezza</a></p>
        </div>}
        {(section === "documents" || section === "practices") && <ProfessionalTools mode={section} onBack={() => navigateSection("home")} organizationId={activeOrganizationId} />}

        {section === "translate" && <div className="medora-content tool-content">
          <button className="back-link" onClick={() => navigateSection("home")}>← Torna all'inizio</button>
          <div className="tool-intro"><span className="eyebrow-small">STRUMENTO 3 DI 3</span><h1>Traduttore sanitario</h1><p>Prepara un testo che il paziente possa capire nella propria lingua.</p></div>
          <div className="work-panel translate-panel">
            <div className="panel-title"><div><h2>1. Come vuoi caricare il contenuto?</h2><p>Scegli una sola opzione: una foto del documento oppure un file dal computer.</p></div><span className="panel-icon">文</span></div>
            <div className="pro-privacy-notice" role="note"><b>{translateUploadAvailable ? "Caricamento protetto del documento" : "Caricamento documenti non ancora attivo"}</b><p>{translateUploadAvailable ? "Il file viene controllato dall’antivirus e il testo viene estratto in area privata. Dopo il caricamento puoi tradurlo senza copiare manualmente il contenuto." : "Il servizio privato di controllo ed estrazione non è ancora collegato a questo ambiente. Puoi incollare testo sintetico; non caricare dati sanitari reali finché la verifica non è completata."}</p></div>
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
                  <input ref={translateFileRef} className="hidden-input" type="file" accept=".pdf,.txt,.rtf,.jpg,.jpeg,.png,.webp,.heic,.heif,.avif,.tif,.tiff" onChange={(event) => chooseTranslateFile(event.target.files?.[0])} />
                  <button type="button" className="translate-file-picker" onClick={() => translateFileRef.current?.click()}>
                    <span className="upload-icon">↑</span><b>Scegli un file dal computer</b><span>Apri il documento che vuoi tradurre</span><small>PDF, TXT, RTF o immagini</small>
                  </button>
                </>
              )}
              {translateFileError && <p className="pro-error" role="alert">{translateFileError}</p>}
              {translateFile && (
                <div className="selected-file"><span className="file-type">{translateInputMode === "photo" ? "FOTO" : "FILE"}</span><div><b>{translateFile.name}</b><small>{translateDocumentId ? "Caricato e verificato · " : "Selezionato · "}{(translateFile.size / 1024 / 1024).toFixed(2)} MB</small></div><button type="button" onClick={() => {setTranslateFile(null); setTranslateDocumentId(null); setTranslateUploadStatus(""); if (translateFileRef.current) translateFileRef.current.value = ""; if (translatePhotoRef.current) translatePhotoRef.current.value = "";}} aria-label="Rimuovi contenuto">×</button></div>
              )}
              {translateFile && !translateDocumentId && <button type="button" className="account-live-primary" onClick={uploadTranslateFile} disabled={translateUploading || !translateUploadAvailable || !activeOrganizationId}>
                {translateUploading ? "Controllo ed estrazione…" : "Carica e prepara il testo"}
              </button>}
              {!activeOrganizationId && translateFile && <p className="medora-ai-hint">Accedi all’Area personale e seleziona lo studio per caricare il documento.</p>}
              {translateUploadStatus && <p className="medora-ai-hint" role="status">{translateUploadStatus}</p>}
            </div>
            <div className="translate-controls"><label>2. Scegli la lingua<select value={language} onChange={(event) => setLanguage(event.target.value)}>{["Italiano","Inglese","Francese","Spagnolo","Tedesco","Portoghese","Rumeno","Albanese","Arabo","Cinese (semplificato)","Russo","Ucraino","Polacco","Bengalese","Hindi","Urdu","Punjabi","Turco","Olandese","Greco","Serbo","Croato","Bulgaro","Ungherese","Ceco","Slovacco","Svedese","Giapponese","Filippino","Persiano"].map((item) => <option key={item}>{item}</option>)}</select></label><label className="simple-language"><input type="checkbox" checked={simple} onChange={(event) => setSimple(event.target.checked)} /> Usa parole più semplici</label></div>
            <MedoraAiPanel organizationId={activeOrganizationId} task="patient_communication_translation" targetLanguage={language} targetLanguageCode={translationLanguageCodes[language]} selectedDocumentId={translateDocumentId ?? undefined} contextPrefix={simple ? "Traduci in " + language + " usando parole semplici, frasi brevi e un linguaggio accessibile. Non modificare dosaggi, date o indicazioni; segnala ogni passaggio ambiguo." : undefined} onPatientVersionSaved={() => setQrRefreshKey((current) => current + 1)} title="Traduci il testo nella lingua scelta" />
            <div className="coming-note"><b>3. Rivedi prima di condividere</b><p>La traduzione generata dal modello privato deve essere sempre controllata e approvata dal medico. Il testo tradotto non viene inviato automaticamente al paziente.</p></div>
            <section className="qr-delivery-explainer" aria-labelledby="qr-delivery-title">
              <div className="qr-delivery-heading">
                <span className="qr-delivery-symbol" aria-hidden="true">QR</span>
                <div><h3 id="qr-delivery-title">Condividi con un QR sicuro</h3><p>Il paziente apre il messaggio dal proprio telefono. Non deve installare un'app.</p></div>
              </div>
              <ol className="qr-delivery-steps">
                <li><b>Il medico prepara il messaggio</b><span>Controlla e approva il testo prima di creare il QR. Il medico sceglie la lingua prima di creare il QR; il paziente riceve il messaggio già predisposto.</span></li>
                <li><b>Il paziente inquadra il codice</b><span>Con la fotocamera apre la pagina. Prima di leggere il messaggio deve poter consultare l'informativa specifica fornita dall'ente e dichiarare di esserne il destinatario.</span></li>
                <li><b>Il codice si disattiva</b><span>Dopo il primo accesso valido non può essere riutilizzato. Il messaggio resta disponibile per massimo 30 minuti e lo studio può interrompere l’accesso prima.</span></li>
              </ol>
              <p className="qr-delivery-privacy">Il QR contiene solo un codice casuale e non mostra nome, codice fiscale o diagnosi. Prima della lettura, il flusso deve mostrare o rendere disponibile l'informativa approvata dall'ente e registrare la presa visione dichiarata. La dichiarazione non verifica l'identità. Gli eventuali consensi specifici devono essere raccolti separatamente, solo quando richiesti.</p>
              <p className="qr-delivery-demo">Il QR viene creato soltanto dopo il controllo del documento e l’approvazione esplicita della versione nella lingua scelta dal professionista.</p>
              <MedoraQrDelivery organizationId={activeOrganizationId} refreshKey={qrRefreshKey} />
            </section>
          </div>
        </div>}

        {section === "agenda" && <MedoraAgenda organizationId={activeOrganizationId} onBack={() => navigateSection("home")} onOpenAccount={() => navigateSection("account")} onOrganizationSelected={setActiveOrganizationId} />}

        {section === "account" && <div className="medora-content tool-content">
          <button className="back-link" onClick={() => navigateSection("home")}>← Torna all'inizio</button>
          <div className="tool-intro"><span className="eyebrow-small">IL TUO STUDIO</span><h1>Area personale</h1><p>Accedi al tuo profilo e collega lo spazio di lavoro del tuo studio.</p></div>
          <MedoraAccount onStudioSelected={setActiveOrganizationId} passwordRecoveryRequested={passwordRecoveryRequested} onPasswordRecoveryComplete={() => setPasswordRecoveryRequested(false)} />
        </div>}

        <footer className="medora-footer">Sanità360 <span>Strumenti semplici per il lavoro sanitario</span> <a href="/privacy">Privacy e sicurezza</a></footer>
      </section>
    </main>
  );
}
