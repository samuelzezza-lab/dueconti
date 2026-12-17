"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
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
  { id: "documents" as const, title: "Documenti AI", description: "Carica un documento e scegli cosa vuoi fare.", icon: "▤", color: "blue" },
  { id: "practices" as const, title: "Controllo pratiche", description: "Controlla i documenti con una lista semplice.", icon: "✓", color: "blue" },
  { id: "translate" as const, title: "Traduttore sanitario", description: "Prepara un testo nella lingua del paziente.", icon: "文", color: "blue" },
];

export default function HomePage() {
  const [section, setSection] = useState<Section>("home");
  const [chatInput, setChatInput] = useState("");
  const [document, setDocument] = useState<File | null>(null);
  const [practice, setPractice] = useState<File | null>(null);
  const [translateInputMode, setTranslateInputMode] = useState<TranslateInputMode>("photo");
  const [translateFile, setTranslateFile] = useState<File | null>(null);
  const [translateFileError, setTranslateFileError] = useState("");
  const [translationServicesAvailable, setTranslationServicesAvailable] = useState(false);
  const [translationBusy, setTranslationBusy] = useState(false);
  const [translationText, setTranslationText] = useState("");
  const [translationStatus, setTranslationStatus] = useState("");
  const translateFileRef = useRef<HTMLInputElement>(null);
  const translatePhotoRef = useRef<HTMLInputElement>(null);
  const [language, setLanguage] = useState("Inglese");
  const [simple, setSimple] = useState(false);
  const [activeOrganizationId, setActiveOrganizationId] = useState<string | null>(null);
  const [passwordRecoveryRequested, setPasswordRecoveryRequested] = useState(false);

  useEffect(() => {
    let active = true;
    async function checkTranslationServices() {
      if (!activeOrganizationId) {
        setTranslationServicesAvailable(false);
        return;
      }
      try {
        const { data, error } = await medoraSupabase.auth.getSession();
        const token = data.session?.access_token;
        if (error || !token) {
          if (active) setTranslationServicesAvailable(false);
          return;
        }
        const [uploadResponse, ocrResponse] = await Promise.all([
          fetch("/api/medora/documents", { cache: "no-store" }),
          fetch("/api/medora/document-extraction", {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          }),
        ]);
        const [upload, ocr] = await Promise.all([
          uploadResponse.json().catch(() => null) as Promise<{ available?: boolean } | null>,
          ocrResponse.json().catch(() => null) as Promise<{ available?: boolean } | null>,
        ]);
        if (active) setTranslationServicesAvailable(
          uploadResponse.ok && upload?.available === true &&
          ocrResponse.ok && ocr?.available === true
        );
      } catch {
        if (active) setTranslationServicesAvailable(false);
      }
    }
    void checkTranslationServices();
    return () => { active = false; };
  }, [activeOrganizationId]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const accountFlow = params.get("account");
    const authHash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const invitationFlow = authHash.get("type") === "invite";
    if (accountFlow === "recovery" || accountFlow === "confirm" || invitationFlow) {
      setSection("account");
      if (accountFlow === "recovery" || invitationFlow) setPasswordRecoveryRequested(true);
      params.delete("account");
    }
    if (params.get("section") === "agenda") {
      setSection("agenda");
      params.delete("section");
    }
    const query = params.toString();
    window.history.replaceState(null, "", window.location.pathname + (query ? "?" + query : "") + window.location.hash);
  }, []);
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
    if (!file) return;
    const allowed = [".pdf", ".txt", ".rtf", ".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".avif", ".tif", ".tiff"];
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
    setTranslationText("");
    setTranslationStatus("");
  }

  async function extractTranslationFile() {
    if (!activeOrganizationId || !translateFile || !translationServicesAvailable || translationBusy) return;
    setTranslationBusy(true);
    setTranslateFileError("");
    setTranslationStatus("");
    setTranslationText("");
    try {
      const { data, error } = await medoraSupabase.auth.getSession();
      const token = data.session?.access_token;
      if (error || !token) throw new Error("Accedi nuovamente al tuo account per continuare.");
      const form = new FormData();
      form.set("organizationId", activeOrganizationId);
      form.set("file", translateFile, "translation-source");
      const uploadResponse = await fetch("/api/medora/documents", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
        cache: "no-store",
      });
      const upload = await uploadResponse.json().catch(() => null) as { documentId?: string; error?: string } | null;
      if (!uploadResponse.ok || !upload?.documentId) {
        throw new Error(upload?.error ?? "Il documento non ha superato il controllo antivirus.");
      }
      const extractionResponse = await fetch("/api/medora/document-extraction", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ organizationId: activeOrganizationId, documentId: upload.documentId }),
        cache: "no-store",
      });
      const extraction = await extractionResponse.json().catch(() => null) as { text?: string; error?: string; totalChars?: number } | null;
      if (!extractionResponse.ok || !extraction?.text) {
        throw new Error(extraction?.error ?? "Non è stato possibile leggere il testo del documento.");
      }
      setTranslationText(extraction.text);
      setTranslationStatus("Testo estratto. Controllalo e correggi eventuali errori prima di tradurlo.");
    } catch (caught) {
      setTranslateFileError(caught instanceof Error ? caught.message : "Estrazione non disponibile. Riprova più tardi.");
    } finally {
      setTranslationBusy(false);
    }
  }

  function submitChat(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const value = chatInput.trim().toLocaleLowerCase("it"); if (!value) return; if (/agenda|appuntament|calendario/.test(value)) navigateSection("agenda"); else if (/pratiche|controll|modul|richiest/.test(value)) navigateSection("practices"); else if (/trad|lingua|paziente/.test(value)) navigateSection("translate"); else navigateSection("documents"); setChatInput(""); }
  function chooseFile(file: File | undefined, target: "document" | "practice") {
    if (!file) return;
    if (target === "document") setDocument(file);
    else setPractice(file);
  }

  return (
    <main className="medora-app">
      <aside className="s360-sidebar">
        <button className="s360-brand" onClick={() => navigateSection("home")} aria-label="Vai alla nuova chat"><span className="s360-logo">✚<i>⌁</i></span><span><b>Sanità<span>360</span></b><small>AI per la sanità, al tuo fianco</small></span></button>
        <nav className="s360-nav" aria-label="Menu principale">
          <button className={section === "home" ? "active" : ""} onClick={() => navigateSection("home")}><span>▣</span>Nuova chat</button>
          <button className={section === "documents" ? "active" : ""} onClick={() => navigateSection("documents")}><span>▤</span>Documenti AI</button>
          <button className={section === "practices" ? "active" : ""} onClick={() => navigateSection("practices")}><span>☑</span>Controllo pratiche</button>
          <button className={section === "translate" ? "active" : ""} onClick={() => navigateSection("translate")}><span>文</span>Traduttore sanitario</button>
          <button className={section === "agenda" ? "active" : ""} onClick={() => navigateSection("agenda")}><span>▦</span>Agenda</button>
          <div className="s360-nav-divider" /><button className="muted" onClick={() => navigateSection("home")}><span>◷</span>Cronologia chat</button>
          <button onClick={() => navigateSection("account")}><span>⚙</span>Impostazioni</button><button onClick={() => navigateSection("account")}><span>♙</span>Account</button>
        </nav>
        <div className="s360-privacy"><span>◆</span><div><b>I tuoi dati sono al sicuro</b><small>Conformità GDPR e massima privacy</small></div></div>
        <div className="s360-sidebar-footer"><span>♡</span><div><b>Sanità360</b><small>Innovazione. Accessibilità. Cura.</small></div></div>
      </aside>

      <section className="s360-main">
        <header className="s360-topbar"><div></div><button className="s360-profile" onClick={() => navigateSection("account")}><span>D</span><b>Dott. Rossi</b><i>⌄</i></button></header>
        {section === "home" && <div className="s360-chat-home">
          <div className="s360-welcome"><div className="s360-app-mark">✚<i>⌁</i></div><h1>Ciao <em>Dott. Rossi</em> 👋</h1><h2>Come posso aiutarti oggi?</h2><p>Il tuo assistente AI per semplificare il lavoro, migliorare la comunicazione<br className="desktop-break" /> e offrire un’assistenza sanitaria più accessibile.</p></div>
          <div className="s360-tool-grid">
            <button className="s360-tool-card blue" onClick={() => navigateSection("documents")}><span className="s360-tool-icon">▤</span><b>Documenti AI</b><p>Carica un documento e ottieni un riassunto o una spiegazione chiara.</p><i>→</i></button>
            <button className="s360-tool-card green" onClick={() => navigateSection("practices")}><span className="s360-tool-icon">✓</span><b>Controllo pratiche</b><p>Verifica lo stato delle pratiche e ricevi un riepilogo immediato.</p><i>→</i></button>
            <button className="s360-tool-card purple" onClick={() => navigateSection("translate")}><span className="s360-tool-icon">文</span><b>Traduttore sanitario</b><p>Traduci e semplifica informazioni mediche per i tuoi pazienti.</p><i>→</i></button>
            <button className="s360-tool-card orange" onClick={() => navigateSection("agenda")}><span className="s360-tool-icon">▦</span><b>Agenda</b><p>Collega le tue agende e gestisci gli appuntamenti.</p><i>→</i></button>
          </div>
          <div className="s360-assistant-row"><div className="s360-assistant-avatar">✚<i>⌁</i></div><div className="s360-assistant-message"><p>Sono qui per aiutarti. Puoi:</p><ul><li>Caricare una foto o un documento</li><li>Inserire un testo o caricare un file</li><li>Chiedere una traduzione in 30 lingue</li><li>Gestire la tua agenda sanitaria</li></ul><p>Fammi sapere cosa vuoi fare!</p></div></div>
          <form className="s360-composer" onSubmit={submitChat}><button type="button" aria-label="Carica un file" onClick={() => navigateSection("documents")}>⌁</button><input value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder="Scrivi qui la tua richiesta..." aria-label="Scrivi qui la tua richiesta" /><button type="submit" aria-label="Invia richiesta">➤</button></form>
        </div>}{(section === "documents" || section === "practices") && <ProfessionalTools mode={section} onBack={() => navigateSection("home")} organizationId={activeOrganizationId} />}

        {section === "translate" && <div className="medora-content tool-content">
          <button className="back-link" onClick={() => navigateSection("home")}>← Torna all'inizio</button>
          <div className="tool-intro"><span className="eyebrow-small">STRUMENTO 3 DI 3</span><h1>Traduttore sanitario</h1><p>Prepara un testo che il paziente possa capire nella propria lingua.</p></div>
          <div className="work-panel translate-panel">
            <div className="panel-title"><div><h2>1. Come vuoi caricare il contenuto?</h2><p>Scegli una sola opzione: una foto del documento oppure un file dal computer.</p></div><span className="panel-icon">文</span></div>
            <div className="pro-privacy-notice" role="note"><b>Il file selezionato non viene ancora letto</b><p>Per provare la traduzione, incolla il testo nel riquadro sottostante. Fino alla verifica dei contratti e delle misure privacy, usa soltanto contenuti fittizi senza dati personali o sanitari reali.</p></div>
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
            {translateFile && (
              <div className="translation-extraction-actions">
                <button type="button" className="account-live-primary" onClick={extractTranslationFile} disabled={!activeOrganizationId || !translationServicesAvailable || translationBusy}>
                  {translationBusy ? "Controllo e lettura in corso…" : "Leggi il testo del documento"}
                </button>
                {!translationServicesAvailable && <p className="medora-ai-hint">Lettura file non disponibile: antivirus e OCR privati devono essere configurati e verificati.</p>}
                {translationStatus && <p className="pro-upload-success" role="status">{translationStatus}</p>}
              </div>
            )}
            <MedoraAiPanel organizationId={activeOrganizationId} task="patient_communication_translation" targetLanguage={language} simplifiedLanguage={simple} initialText={translationText} title="Traduci il testo nella lingua scelta" />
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
              <p className="qr-delivery-demo">Il codice viene creato soltanto per documenti già verificati e per una versione nella lingua scelta e approvata dal professionista. Se non trovi documenti nell'elenco, la pipeline documentale non è ancora pronta: il QR resta correttamente bloccato.</p>
              <MedoraQrDelivery organizationId={activeOrganizationId} />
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
