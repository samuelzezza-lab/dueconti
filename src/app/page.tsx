"use client";

import { useEffect, useRef, useState } from "react";
import "./clinic-demo.css";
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
          <span className="s360-logo">✚<i>⌁</i></span><span><b>Sanità<span>360</span></b><small>Il tuo assistente sanitario</small></span>
        </button>
        <nav className="s360-nav" aria-label="Strumenti Sanità360">
          <button className={section === "home" ? "active" : ""} onClick={() => navigateSection("home")}><span>⌂</span> Home</button>
          <button className={section === "documents" ? "active" : ""} onClick={() => navigateSection("documents")}><span>▤</span> Documenti AI</button>
          <button className={section === "practices" ? "active" : ""} onClick={() => navigateSection("practices")}><span>✓</span> Controllo pratiche</button>
          <button className={section === "translate" ? "active" : ""} onClick={() => navigateSection("translate")}><span>文</span> Traduttore sanitario</button>
          <button className={section === "agenda" ? "active" : ""} onClick={() => navigateSection("agenda")}><span>▦</span> Agenda</button>
          <div className="s360-nav-divider" />
          <button className={section === "account" ? "active" : "muted"} onClick={() => navigateSection("account")}><span>◉</span> Il mio studio</button>
        </nav>
        <div className="s360-privacy"><span>♧</span><div><b>Spazio protetto</b><small>Controlla sempre i contenuti prima di condividerli.</small></div></div>
        <div className="s360-sidebar-footer"><span>✚</span><div><b>Sanità360</b><small>Strumenti per i professionisti sanitari</small></div></div>
      </aside>
      <section className="s360-main">
        <header className="s360-topbar">
          <span />
          <button className="s360-profile" onClick={() => navigateSection("account")}><span>●</span> Area professionisti <i>⌄</i></button>
        </header>
        {section === "home" && <div className="s360-chat-home">
          <div className="s360-welcome">
            <div className="s360-app-mark">✚<i>⌁</i></div>
            <h1>Benvenuto in <em>Sanità360</em></h1>
            <h2>Il tuo assistente sanitario, in un unico spazio.</h2>
            <p>Come posso aiutarti oggi? Scegli uno strumento oppure scrivi la tua richiesta.</p>
          </div>
          <div className="s360-tool-grid">
            <button className="s360-tool-card blue" onClick={() => navigateSection("documents")}><span className="s360-tool-icon">▤</span><b>Documenti AI</b><p>Leggi, organizza e prepara documenti sanitari.</p><i>›</i></button>
            <button className="s360-tool-card green" onClick={() => navigateSection("practices")}><span className="s360-tool-icon">✓</span><b>Controllo pratiche</b><p>Verifica documenti, pratiche e scadenze.</p><i>›</i></button>
            <button className="s360-tool-card purple" onClick={() => navigateSection("translate")}><span className="s360-tool-icon">文</span><b>Traduttore sanitario</b><p>Prepara istruzioni comprensibili in 30 lingue.</p><i>›</i></button>
            <button className="s360-tool-card orange" onClick={() => navigateSection("agenda")}><span className="s360-tool-icon">▦</span><b>Agenda</b><p>Gestisci gli appuntamenti del tuo studio.</p><i>›</i></button>
          </div>
          <div className="s360-assistant-row"><div className="s360-assistant-avatar">✚<i>⌁</i></div><div className="s360-assistant-message s360-how"><p><b>Ecco come funziona Sanità360</b></p><ul><li>Accedi dall’Area personale e scegli il tuo studio.</li><li>Apri uno strumento: Documenti AI, Controllo pratiche, Traduttore o Agenda.</li><li>Carica una foto o un file, oppure scrivi il testo.</li><li>Controlla e correggi il risultato. Niente arriva al paziente senza la tua approvazione.</li></ul><p>Scegli una scheda qui sopra oppure scrivimi cosa ti serve.</p></div></div>
          <form className="s360-composer" onSubmit={submitChat}><button type="button" aria-label="Apri caricamento documenti" onClick={() => navigateSection("documents")}>⌁</button><input value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder="Scrivi qui la tua richiesta..." aria-label="Scrivi qui la tua richiesta" /><button type="submit" aria-label="Invia richiesta">➤</button></form>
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
