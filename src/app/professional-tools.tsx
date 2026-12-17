"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import MedoraAiPanel, { type MedoraAiTask } from "./medora-ai-panel";
import { medoraSupabase } from "@/lib/medora-client";

type Profession = "doctor" | "physio";
type DocumentTask = "understand" | "find" | "compare" | "draft";
type PracticeType = "clinical" | "insurance" | "administrative";
type UploadedDocument = { documentId: string; name: string };

const documentTasks: { id: DocumentTask; title: string; description: string }[] = [
  { id: "understand", title: "Capire un documento", description: "Preparare una spiegazione e un riepilogo del contenuto." },
  { id: "find", title: "Trovare informazioni", description: "Individuare date, nominativi e passaggi già presenti nel documento." },
  { id: "compare", title: "Confrontare documenti", description: "Mettere a confronto due o più documenti e rilevare differenze testuali." },
  { id: "draft", title: "Preparare una bozza", description: "Organizzare le informazioni in una bozza da controllare e approvare." },
];

const practiceTemplates: Record<Profession, Record<PracticeType, string[]>> = {
  doctor: {
    clinical: [
      "Identità e riferimenti della persona verificati secondo la procedura dello studio",
      "Documentazione clinica pertinente presente e leggibile",
      "Date e riferimenti temporali coerenti",
      "Eventuale prescrizione o invio presente, se richiesto per questo percorso",
      "Moduli e consensi applicabili verificati",
      "Firme e campi obbligatori controllati",
      "Eventuali allegati richiesti dal percorso presenti",
    ],
    insurance: [
      "Richiesta o modulo della compagnia identificato",
      "Documenti richiesti dalla specifica compagnia individuati",
      "Referti o certificazioni pertinenti presenti, se richiesti",
      "Date e dati anagrafici confrontati",
      "Firme e autorizzazioni richieste verificate",
      "Allegati leggibili e completi",
    ],
    administrative: [
      "Tipo di richiesta amministrativa identificato",
      "Modulistica aggiornata secondo la procedura dello studio",
      "Campi obbligatori compilati",
      "Date e riferimenti verificati",
      "Firme richieste controllate",
      "Allegati previsti presenti",
    ],
  },
  physio: {
    clinical: [
      "Consenso e informativa applicabili verificati",
      "Valutazione iniziale presente, se prevista dal percorso",
      "Obiettivi e programma riabilitativo documentati",
      "Diario delle sedute aggiornato",
      "Misure o scale di valutazione presenti, se utilizzate",
      "Eventuali prescrizioni o indicazioni ricevute allegate, se pertinenti",
      "Relazione o riepilogo conclusivo presente, se previsto",
    ],
    insurance: [
      "Richiesta o modulo della compagnia identificato",
      "Documentazione richiesta dalla specifica compagnia individuata",
      "Valutazione e relazione presenti, se richieste",
      "Date delle sedute e del percorso confrontate",
      "Ricevute o documenti amministrativi richiesti presenti",
      "Firme e allegati verificati",
    ],
    administrative: [
      "Dati e riferimenti della pratica verificati",
      "Preventivo o accordo economico presente, se utilizzato",
      "Moduli e consensi applicabili controllati",
      "Date e registrazioni delle sedute coerenti",
      "Firme richieste verificate",
      "Documenti amministrativi previsti presenti",
    ],
  },
};

const practiceLabels: Record<PracticeType, string> = {
  clinical: "Documentazione del percorso",
  insurance: "Pratica assicurativa o rimborso",
  administrative: "Pratica amministrativa",
};

const allowedExtensions = [".pdf", ".png", ".jpg", ".jpeg", ".webp", ".heic", ".heif", ".avif", ".tif", ".tiff", ".rtf", ".txt"];

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function ProfessionalTools({ mode, onBack, organizationId }: { mode: "documents" | "practices"; onBack: () => void; organizationId: string | null }) {
  const [profession, setProfession] = useState<Profession>("doctor");
  const [task, setTask] = useState<DocumentTask>("understand");
  const [practiceType, setPracticeType] = useState<PracticeType>("clinical");
  const [files, setFiles] = useState<File[]>([]);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadAvailable, setUploadAvailable] = useState(false);
  const [ocrAvailable, setOcrAvailable] = useState(false);
  const [uploadedDocuments, setUploadedDocuments] = useState<UploadedDocument[]>([]);
  const [extractingDocumentId, setExtractingDocumentId] = useState<string | null>(null);
  const [deletingDocumentId, setDeletingDocumentId] = useState<string | null>(null);
  const [extractedText, setExtractedText] = useState("");
  const [extractionStatus, setExtractionStatus] = useState("");
  const [uploadStatus, setUploadStatus] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/medora/documents", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null) as { available?: boolean } | null;
        if (active && response.ok) setUploadAvailable(payload?.available === true);
      })
      .catch(() => {
        if (active) setUploadAvailable(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    medoraSupabase.auth.getSession()
      .then(async ({ data, error: sessionError }) => {
        const accessToken = data.session?.access_token;
        if (sessionError || !accessToken) return null;
        return fetch("/api/medora/document-extraction", {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: "no-store",
        });
      })
      .then(async (response) => {
        if (!response) {
          if (active) setOcrAvailable(false);
          return;
        }
        const payload = await response.json().catch(() => null) as { available?: boolean } | null;
        if (active && response.ok) setOcrAvailable(payload?.available === true);
      })
      .catch(() => {
        if (active) setOcrAvailable(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setFiles([]);
    setUploadedDocuments([]);
    setExtractedText("");
    setExtractionStatus("");
    setUploadStatus("");
  }, [organizationId]);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const checklist = useMemo(() => practiceTemplates[profession][practiceType], [profession, practiceType]);
  const checkedCount = checklist.filter((_, index) => checked[`${profession}-${practiceType}-${index}`]).length;

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;
    setError("");
    const incoming = Array.from(fileList);
    const invalid = incoming.find((file) => !allowedExtensions.some((ext) => file.name.toLowerCase().endsWith(ext)));
    if (invalid) {
      setError(`Il formato di “${invalid.name}” non è supportato. Scegli PDF, TXT, RTF o immagini JPG, PNG, HEIC/HEIF, WebP, AVIF o TIFF.`);
      if (photoInputRef.current) photoInputRef.current.value = "";
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    const tooLarge = incoming.find((file) => file.size > 15 * 1024 * 1024);
    if (tooLarge) {
      setError(`“${tooLarge.name}” supera il limite di 15 MB per file.`);
      if (photoInputRef.current) photoInputRef.current.value = "";
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    const combined = [...files, ...incoming];
    if (combined.length > 10) {
      setError("Puoi selezionare al massimo 10 file alla volta.");
      if (photoInputRef.current) photoInputRef.current.value = "";
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setFiles(combined);
    if (photoInputRef.current) photoInputRef.current.value = "";
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function removeFile(index: number) {
    setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index));
  }

  async function uploadSelectedFiles() {
    if (!organizationId || !uploadAvailable || files.length === 0 || uploading) return;
    setUploading(true);
    setUploadStatus("");
    setError("");
    try {
      const { data: sessionData, error: sessionError } = await medoraSupabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (sessionError || !accessToken) throw new Error("Accedi nuovamente al tuo account per caricare i documenti.");
      let completed = 0;
      for (const file of files) {
        const form = new FormData();
        form.set("organizationId", organizationId);
        form.set("file", file, "document-upload");
        const response = await fetch("/api/medora/documents", {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
          body: form,
          cache: "no-store",
        });
        const payload = await response.json().catch(() => null) as { error?: string; status?: string; message?: string; documentId?: string } | null;
        if (!response.ok || !payload?.documentId) throw new Error(payload?.error ?? "Caricamento non riuscito. Il file non è stato accettato.");
        completed += 1;
        setUploadedDocuments((current) => [...current, { documentId: payload.documentId!, name: file.name }]);
        setFiles((current) => current.filter((item) => item !== file));
        setUploadStatus(`${completed} di ${files.length} file verificati con antivirus.`);
      }
      setUploadStatus(`Caricamento completato: ${completed} file hanno superato il controllo antivirus. L'analisi AI non è ancora attiva.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Caricamento non riuscito. Riprova più tardi.");
    } finally {
      setUploading(false);
    }
  }

  async function extractDocument(document: UploadedDocument) {
    if (!organizationId || !ocrAvailable || extractingDocumentId) return;
    setExtractingDocumentId(document.documentId);
    setExtractionStatus("");
    setError("");
    try {
      const { data: sessionData, error: sessionError } = await medoraSupabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (sessionError || !accessToken) throw new Error("Accedi nuovamente al tuo account per estrarre il testo.");
      const response = await fetch("/api/medora/document-extraction", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ organizationId, documentId: document.documentId }),
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as {
        error?: string; text?: string; pages?: { page: number; text: string }[];
        engine?: string; engineVersion?: string; totalChars?: number; humanReviewRequired?: boolean;
      } | null;
      if (!response.ok || !payload?.text || payload.humanReviewRequired !== true) {
        if (response.status === 413) throw new Error("Documento troppo lungo: prova a dividerlo in file più piccoli.");
        if (response.status === 415) throw new Error("Questo formato non è ancora supportato per l'estrazione.");
        if (response.status === 503) throw new Error("Servizio OCR privato non disponibile. Il documento originale non è stato modificato.");
        throw new Error(payload?.error ?? "Non è stato possibile estrarre il testo.");
      }
      const section = `DOCUMENTO: ${document.name}\n${payload.text}`;
      const combined = extractedText ? `${extractedText}\n\n---\n\n${section}` : section;
      if (combined.length > 30_000) throw new Error("Il testo complessivo supera 30.000 caratteri. Elabora meno documenti alla volta.");
      setExtractedText(combined);
      setExtractionStatus(`Testo estratto da ${document.name}. Controlla e correggi il testo prima di elaborarlo.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Estrazione non riuscita.");
    } finally {
      setExtractingDocumentId(null);
    }
  }

  async function deleteDocument(document: UploadedDocument) {
    if (!organizationId || uploading || extractingDocumentId || deletingDocumentId) return;
    if (!window.confirm(`Eliminare definitivamente “${document.name}” e revocare ogni QR o sessione paziente collegata?`)) return;
    setDeletingDocumentId(document.documentId);
    setError("");
    setUploadStatus("");
    try {
      const { data: sessionData, error: sessionError } = await medoraSupabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (sessionError || !accessToken) throw new Error("Accedi nuovamente al tuo account per eliminare il documento.");
      const query = new URLSearchParams({ organizationId, documentId: document.documentId });
      const response = await fetch(`/api/medora/documents?${query.toString()}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as { error?: string; message?: string; deleted?: boolean } | null;
      if (!response.ok || payload?.deleted !== true) throw new Error(payload?.error ?? "Eliminazione non completata. Verifica lo stato prima di riprovare.");
      setUploadedDocuments((current) => current.filter((item) => item.documentId !== document.documentId));
      setExtractedText("");
      setExtractionStatus("");
      setUploadStatus(payload.message ?? "Documento eliminato e condivisioni revocate.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Eliminazione non riuscita.");
    } finally {
      setDeletingDocumentId(null);
    }
  }

  function toggleChecklist(index: number) {
    const key = `${profession}-${practiceType}-${index}`;
    setChecked((current) => ({ ...current, [key]: !current[key] }));
  }

  const isDocuments = mode === "documents";

  return (
    <div className="medora-content tool-content professional-tool-content">
      <button className="back-link" type="button" onClick={onBack}>← Torna all’inizio</button>
      <div className="tool-intro">
        <span className="eyebrow-small">{isDocuments ? "DOCUMENTI DELLO STUDIO" : "VERIFICA DOCUMENTAZIONE"}</span>
        <h1>{isDocuments ? "Documenti AI" : "Controllo pratiche"}</h1>
        <p>{isDocuments
          ? "Prima scegli cosa vuoi ottenere. Poi aggiungi una foto o un file: dopo i controlli di sicurezza puoi estrarre il testo e rivederlo prima di elaborarlo."
          : "Scegli il tipo di pratica, aggiungi i documenti e segna ciò che hai verificato."}</p>
      </div>

      <section className="pro-workspace" aria-label={isDocuments ? "Area Documenti AI" : "Area Controllo pratiche"}>
        {!isDocuments && (
          <div className="pro-step">
            <div className="pro-step-heading">
              <span className="pro-step-number">1</span>
              <div><h2>Che tipo di studio hai?</h2><p>La lista di controllo cambia in base alla professione.</p></div>
            </div>
            <div className="pro-choice-grid pro-profession-grid">
              <button type="button" className={profession === "doctor" ? "pro-choice selected" : "pro-choice"} aria-pressed={profession === "doctor"} onClick={() => { setProfession("doctor"); setChecked({}); }}>
                <span className="pro-choice-icon">MD</span><span><b>Studio medico</b><small>Medico e ambulatorio</small></span><span className="pro-choice-check">{profession === "doctor" ? "✓" : ""}</span>
              </button>
              <button type="button" className={profession === "physio" ? "pro-choice selected" : "pro-choice"} aria-pressed={profession === "physio"} onClick={() => { setProfession("physio"); setChecked({}); }}>
                <span className="pro-choice-icon">F</span><span><b>Studio di fisioterapia</b><small>Fisioterapista e riabilitazione</small></span><span className="pro-choice-check">{profession === "physio" ? "✓" : ""}</span>
              </button>
            </div>
          </div>
        )}

        {isDocuments ? (
          <div className="pro-step">
            <div className="pro-step-heading">
              <span className="pro-step-number">1</span>
              <div><h2>Che cosa vuoi fare?</h2><p>Scegli una sola attività. Potrai cambiare idea in qualsiasi momento.</p></div>
            </div>
            <div className="pro-task-grid">
              {documentTasks.map((item, index) => (
                <button key={item.id} type="button" className={task === item.id ? "pro-task selected" : "pro-task"} aria-pressed={task === item.id} onClick={() => setTask(item.id)}>
                  <span className="pro-task-index">0{index + 1}</span><b>{item.title}</b><small>{item.description}</small>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="pro-step">
            <div className="pro-step-heading">
              <span className="pro-step-number">2</span>
              <div><h2>Che tipo di pratica stai preparando?</h2><p>La lista è un promemoria personalizzabile, non un elenco universale di obblighi.</p></div>
            </div>
            <div className="pro-practice-types">
              {(Object.keys(practiceLabels) as PracticeType[]).map((type) => (
                <button key={type} type="button" className={practiceType === type ? "pro-type selected" : "pro-type"} aria-pressed={practiceType === type} onClick={() => { setPracticeType(type); setChecked({}); }}>
                  <b>{practiceLabels[type]}</b><span>{practiceType === type ? "Selezionata" : "Seleziona"}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="pro-step">
          <div className="pro-step-heading">
            <span className="pro-step-number">{isDocuments ? "2" : "3"}</span>
            <div><h2>{isDocuments ? "Carica foto o inserisci file" : "Aggiungi i documenti della pratica"}</h2><p>Puoi aggiungere foto o documenti dal dispositivo. Massimo 10 file, 15 MB ciascuno.</p></div>
          </div>
          <div className="pro-privacy-notice" role="note"><b>Protezione dei documenti</b><p>I file selezionati vengono inviati solo se il servizio antivirus privato è configurato e disponibile. Se attivo, l'OCR elabora il documento pulito in un servizio separato e cancella i file temporanei; il testo estratto compare qui e non viene inviato all'AI finché non premi tu “Avvia elaborazione”. Prima di usare dati reali, lo studio deve completare verifiche privacy, autorizzazioni e sicurezza. Antivirus e OCR non certificano la correttezza clinica o legale.</p></div>
          <input ref={photoInputRef} className="hidden-input" type="file" multiple accept="image/*" capture="environment" onChange={(event) => addFiles(event.target.files)} />
          <input ref={fileInputRef} className="hidden-input" type="file" multiple accept=".pdf,.rtf,.txt" onChange={(event) => addFiles(event.target.files)} />
          <div className="pro-upload-choices">
            <button type="button" className="pro-upload-choice" onClick={() => photoInputRef.current?.click()}>
              <span className="pro-upload-icon">▧</span><b>Carica una foto</b><small>Scatta una foto o scegline una</small>
            </button>
            <button type="button" className="pro-upload-choice" onClick={() => fileInputRef.current?.click()}>
              <span className="pro-upload-icon">↑</span><b>Inserisci un file</b><small>Scegli PDF, TXT o RTF</small>
            </button>
          </div>
          {error && <p className="pro-error" role="alert">{error}</p>}
          {files.length > 0 && <div className="pro-file-list" aria-live="polite">
            {files.map((file, index) => <div className="pro-file" key={`${file.name}-${file.lastModified}-${index}`}>
              <span className="pro-file-icon">FILE</span><span className="pro-file-name"><b>{file.name}</b><small>{formatSize(file.size)}</small></span>
              <button type="button" onClick={() => removeFile(index)} aria-label={`Rimuovi ${file.name}`} disabled={uploading}>Rimuovi</button>
            </div>)}
          </div>}
          <button type="button" className="pro-upload-submit" onClick={uploadSelectedFiles} disabled={!organizationId || !uploadAvailable || files.length === 0 || uploading}>
            {uploading ? "Caricamento e scansione in corso…" : "Carica e verifica i file"}
          </button>
          {!organizationId && <p className="pro-upload-hint">Seleziona prima uno studio per caricare i documenti.</p>}
          {organizationId && !uploadAvailable && <p className="pro-upload-hint" role="status">Caricamento non ancora attivo: lo studio deve collegare il servizio antivirus privato e completare le verifiche di sicurezza.</p>}
          {uploadedDocuments.length > 0 && <div className="pro-file-list" aria-label="Documenti caricati e verificati">
            {uploadedDocuments.map((document) => (
              <div className="pro-file" key={document.documentId}>
                <span className="pro-file-icon">OK</span>
                <span className="pro-file-name"><b>{document.name}</b><small>Antivirus superato · archivio privato</small></span>
                <button type="button" onClick={() => extractDocument(document)} disabled={!ocrAvailable || !!extractingDocumentId || !!deletingDocumentId}>
                  {extractingDocumentId === document.documentId ? "Estrazione…" : "Estrai testo"}
                </button>
                <button type="button" onClick={() => deleteDocument(document)} disabled={!!extractingDocumentId || !!deletingDocumentId || uploading}>
                  {deletingDocumentId === document.documentId ? "Eliminazione…" : "Elimina"}
                </button>
              </div>
            ))}
          </div>}
          {uploadedDocuments.length > 0 && !ocrAvailable && <p className="pro-upload-hint" role="status">Estrazione automatica non ancora attiva: il servizio OCR isolato non è collegato.</p>}
          {extractionStatus && <p className="pro-upload-success" role="status">{extractionStatus}</p>}
          {extractedText && <p className="pro-upload-hint">Il testo estratto è stato inserito nel campo di elaborazione. Rivedilo: l'OCR può commettere errori.</p>}
          {uploadStatus && <p className="pro-upload-success" role="status">{uploadStatus}</p>}
        </div>

        {!isDocuments && (
          <div className="pro-step">
            <div className="pro-step-heading">
              <span className="pro-step-number">4</span>
              <div><h2>Controlla un punto alla volta</h2><p>Spunta solo ciò che hai verificato direttamente. Puoi lasciare vuoti i punti non applicabili.</p></div>
            </div>
            <div className="pro-checklist-summary"><b>{checkedCount} di {checklist.length} controlli segnati</b><span>{Math.round((checkedCount / checklist.length) * 100)}%</span></div>
            <div className="pro-progress"><span style={{ width: `${(checkedCount / checklist.length) * 100}%` }} /></div>
            <div className="pro-checklist">
              {checklist.map((item, index) => {
                const key = `${profession}-${practiceType}-${index}`;
                return <label className="pro-check-item" key={key}><input type="checkbox" checked={!!checked[key]} onChange={() => toggleChecklist(index)} /><span>{item}</span></label>;
              })}
            </div>
            <p className="pro-checklist-footnote">Questa checklist è un supporto organizzativo generico. Adatta i controlli alle regole applicabili, al tipo di prestazione, alla compagnia o all'ente richiedente. Non certifica la completezza legale o clinica della pratica.</p>
          </div>
        )}

        <MedoraAiPanel
          organizationId={organizationId}
          task={isDocuments
            ? ({
                understand: "administrative_document_summary",
                find: "administrative_document_extraction",
                compare: "administrative_document_comparison",
                draft: "administrative_document_draft",
              } satisfies Record<DocumentTask, MedoraAiTask>)[task]
            : "practice_completeness_check"}
          title={isDocuments ? "Elabora il testo del documento" : "Verifica il testo della pratica"}
          initialText={extractedText}
        />

        <div className="pro-status-note">
          <b>{isDocuments ? (ocrAvailable ? "Estrazione OCR disponibile · AI da configurare" : "OCR e analisi AI non ancora attivi") : "Controllo automatico dei file non ancora attivo"}</b>
          <p>{isDocuments
            ? (ocrAvailable
              ? `Hai selezionato: ${documentTasks.find((item) => item.id === task)?.title.toLowerCase()}. I documenti puliti possono essere estratti in un ambiente OCR isolato; controlla sempre il testo e i riferimenti di pagina. L'elaborazione AI resta separata e richiede un modello privato configurato.`
              : `Hai selezionato: ${documentTasks.find((item) => item.id === task)?.title.toLowerCase()}. Il caricamento viene accettato solo dopo un esito ClamAV pulito. Il servizio OCR isolato non è ancora collegato; l'analisi AI resta separata.`)
            : "Questa versione permette di organizzare manualmente i controlli nel browser. Non legge i file, non rileva automaticamente firme o incongruenze e non stabilisce se una pratica sia legalmente completa."}</p>
        </div>
      </section>
    </div>
  );
}
