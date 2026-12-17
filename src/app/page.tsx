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

  function chooseFile(file: File | undefined, target: "document" | "practice") {
    if (!file) return;
    if (target === "document") setDocument(file);
    else setPractice(file);
  }

  return (
    <main className="medora-app">
      <section className="medora-main">
        <header className="medora-header medora-topbar">
          <button className="medora-brand" onClick={() => navigateSection("home")} aria-label="Vai alla pagina iniziale"><span className="medora-logo">+</span><span className="medora-brand-name">Sanità360</span></button>
          <nav className="medora-nav medora-top-nav" aria-label="Menu principale">
            <button className={section === "home" ? "selected" : ""} onClick={() => navigateSection("home")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg><span className="nav-full">Inizio</span><span className="nav-short">Inizio</span></button>
            <button className={section === "documents" ? "selected" : ""} onClick={() => navigateSection("documents")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6zM14 3v5h5M9 12h6M9 16h6"/></svg><span className="nav-full">Documenti AI</span><span className="nav-short">Documenti</span></button>
            <button className={section === "practices" ? "selected" : ""} onClick={() => navigateSection("practices")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8M9 3h6v3H9zM6 5H4v16h16V5h-2"/><path d="m8 13 2.5 2.5L16 10"/></svg><span className="nav-full">Controllo pratiche</span><span className="nav-short">Pratiche</span></button>
            <button className={section === "translate" ? "selected" : ""} onClick={() => navigateSection("translate")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h11M8.5 3v2M5 8c1.5 3 4 5 7 6M12 8c-1.5 3-4 5-7 6M15 20l4-10 4 10M16.5 16h5"/></svg><span className="nav-full">Traduttore sanitario</span><span className="nav-short">Traduttore</span></button>
            <button className={section === "agenda" ? "selected" : ""} onClick={() => navigateSection("agenda")}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h3M8 17h3"/></svg><span className="nav-full">Agenda</span><span className="nav-short">Agenda</span></button>
            <button className={section === "account" ? "selected" : ""} onClick={() => navigateSection("account")}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg><span className="nav-full">Area personale</span><span className="nav-short">Profilo</span></button>
          </nav>
          <span className="header-demo-pill">Area professionisti</span>
        </header>
        {section === "home" && <div className="medora-content home-content">
          <div className="medora-hero">
            <div className="hero-copy"><h1>Benvenuto in Sanità360</h1><p>Tutti gli strumenti per organizzare il lavoro del tuo studio: agenda, documenti, controlli delle pratiche e traduzioni sanitarie.</p></div>
            <div className="patient-preview"><div className="patient-preview-heading"><b>Un percorso semplice, in un unico posto</b><span>Panoramica delle funzioni · nessun dato di paziente</span></div>
              <div className="patient-flow-step"><span>01</span><div><b>Carica</b><p>Inserisci una foto o un documento dal tuo dispositivo.</p></div></div>
              <div className="patient-flow-step"><span>02</span><div><b>Controlla</b><p>Esamina il contenuto e verifica ogni informazione.</p></div></div>
              <div className="patient-flow-step"><span>03</span><div><b>Organizza e condividi</b><p>Usa gli strumenti disponibili, mantenendo il controllo del professionista.</p></div></div>
            </div>
          </div>
          <div className="tools-heading"><h2>Cosa vuoi fare oggi?</h2></div>
          <div className="medora-tools medora-tools-list">
            <button className="medora-tool-card" onClick={() => navigateSection("agenda")}><span className="tool-symbol"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h3"/></svg></span><span className="tool-card-copy"><h3>Agenda</h3><p>Gestisci gli appuntamenti dello studio.</p></span><span className="tool-arrow">›</span></button><button className="medora-tool-card" onClick={() => navigateSection("documents")}><span className="tool-symbol"><svg viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6zM14 3v5h5M9 12h6M9 16h6"/></svg></span><span className="tool-card-copy"><h3>Documenti AI</h3><p>Carica un documento e scegli cosa vuoi fare.</p></span><span className="tool-arrow">›</span></button>
            <button className="medora-tool-card" onClick={() => navigateSection("practices")}><span className="tool-symbol"><svg viewBox="0 0 24 24"><path d="M8 4h8M9 3h6v3H9zM6 5H4v16h16V5h-2M8 13l2.5 2.5L16 10"/></svg></span><span className="tool-card-copy"><h3>Controllo pratiche</h3><p>Controlla i documenti con una lista semplice.</p></span><span className="tool-arrow">›</span></button>
            <button className="medora-tool-card" onClick={() => navigateSection("translate")}><span className="tool-symbol"><svg viewBox="0 0 24 24"><path d="M3 5h11M8.5 3v2M5 8c1.5 3 4 5 7 6M12 8c-1.5 3-4 5-7 6M15 20l4-10 4 10M16.5 16h5"/></svg></span><span className="tool-card-copy"><h3>Traduttore sanitario</h3><p>Prepara un testo nella lingua del paziente.</p></span><span className="tool-arrow">›</span></button>
            
            <button className="medora-tool-card" onClick={() => navigateSection("account")}><span className="tool-symbol"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></span><span className="tool-card-copy"><h3>La tua area personale</h3><p>Il tuo profilo e le impostazioni dello studio.</p></span><span className="tool-arrow">›</span></button>
          </div>
          <div className="medora-note"><b>Prima di iniziare</b><span>Ambiente in verifica: usa solo contenuti sintetici finché i servizi privati dello studio e le misure privacy non sono stati configurati e collaudati.</span></div>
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
