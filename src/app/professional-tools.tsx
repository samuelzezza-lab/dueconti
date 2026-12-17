"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import MedoraAiPanel, { type MedoraAiTask } from "./medora-ai-panel";
import { medoraSupabase } from "@/lib/medora-client";

type Profession = "doctor" | "physio" | "nurse";
type DocumentTask =
  | "voice_report_from_transcript"
  | "patient_history_summary"
  | "physio_cycle_report"
  | "colleague_letter_draft"
  | "patient_instruction_sheet";
type PracticeTask =
  | "practice_reimbursement_check"
  | "practice_record_audit"
  | "practice_prescription_check"
  | "practice_fse_readiness"
  | "practice_studio_status";

type SavedPracticeCase = {
  id: string;
  task: PracticeTask;
  profession: Profession;
  checked_items: number[];
  status: "in_progress" | "completed";
  document_id: string | null;
  created_at: string;
  updated_at: string;
};

const documentTasks: { id: DocumentTask; title: string; description: string; inputHint: string }[] = [
  { id: "voice_report_from_transcript", title: "Dal vocale alla relazione", description: "Detta una relazione e ottieni una bozza ordinata da correggere e firmare.", inputHint: "Dettatura vocale o trascrizione del professionista" },
  { id: "patient_history_summary", title: "Il paziente in 10 righe", description: "Riepiloga diagnosi documentate, farmaci, interventi e date, indicando le pagine disponibili.", inputHint: "Testo estratto dai referti, con numeri di pagina quando disponibili" },
  { id: "physio_cycle_report", title: "Relazione di fine ciclo", description: "Confronta valutazione iniziale e finale, sedute, dolore, mobilità e forza.", inputHint: "Valutazione iniziale, diario delle sedute e valutazione finale" },
  { id: "colleague_letter_draft", title: "Lettera al collega", description: "Prepara una lettera mirata al medico di base, fisioterapista o specialista.", inputHint: "Informazioni pertinenti e ruolo del collega destinatario" },
  { id: "patient_instruction_sheet", title: "Foglio per il paziente", description: "Una pagina chiara con indicazioni già approvate, tempi e quando ricontattare lo studio.", inputHint: "Indicazioni già approvate dal professionista" },
];

const practiceTasks: { id: PracticeTask; title: string; description: string; inputHint: string }[] = [
  { id: "practice_reimbursement_check", title: "Pronta per il rimborso?", description: "Confronta i documenti con i requisiti del fondo o dell'assicurazione scelti.", inputHint: "Fondo, prestazione e documenti della richiesta" },
  { id: "practice_record_audit", title: "Cartella completa?", description: "Controlla consensi, firme, date, note delle sedute e allegati mancanti.", inputHint: "Cartella e documenti collegati" },
  { id: "practice_prescription_check", title: "Controllo della prescrizione", description: "Verifica i campi formali, il quesito diagnostico, la quantità e le note da controllare.", inputHint: "Testo della prescrizione e riferimenti ufficiali disponibili" },
  { id: "practice_fse_readiness", title: "Pronto per il Fascicolo sanitario?", description: "Lista preliminare dei documenti e delle verifiche, con fonti e applicabilità da confermare.", inputHint: "Tipo di documento, data prestazione, formato e regole applicabili" },
  { id: "practice_studio_status", title: "Semaforo dello studio", description: "Tieni sotto controllo ECM, polizza e prossime scadenze.", inputHint: "Crediti ECM, fabbisogno individuale, polizza e scadenze" },
];

const languages = ["Italiano","Inglese","Francese","Spagnolo","Tedesco","Portoghese","Rumeno","Albanese","Arabo","Cinese (semplificato)","Russo","Ucraino","Polacco","Bengalese","Hindi","Urdu","Punjabi","Turco","Olandese","Greco","Serbo","Croato","Bulgaro","Ungherese","Ceco","Slovacco","Svedese","Giapponese","Filippino","Persiano"];
const languageCodes: Record<string, string> = {
  Italiano: "it", Inglese: "en", Francese: "fr", Spagnolo: "es", Tedesco: "de",
  Portoghese: "pt", Rumeno: "ro", Albanese: "sq", Arabo: "ar", "Cinese (semplificato)": "zh",
  Russo: "ru", Ucraino: "uk", Polacco: "pl", Bengalese: "bn", Hindi: "hi", Urdu: "ur",
  Punjabi: "pa", Turco: "tr", Olandese: "nl", Greco: "el", Serbo: "sr", Croato: "hr",
  Bulgaro: "bg", Ungherese: "hu", Ceco: "cs", Slovacco: "sk", Svedese: "sv",
  Giapponese: "ja", Filippino: "tl", Persiano: "fa",
};

const practiceChecklists: Record<PracticeTask, { doctor: string[]; physio: string[]; nurse: string[] }> = {
  practice_reimbursement_check: {
    doctor: ["Fondo o assicurazione e piano sanitario identificati", "Prescrizione o certificazione richiesta presente", "Prestazione e date corrispondono alla richiesta", "Fattura o documento di spesa leggibile", "Firme e allegati richiesti dal fondo verificati"],
    physio: ["Fondo e specifica garanzia identificati", "Certificazione medica della patologia presente, se richiesta", "Prescrizione dettagliata con numero di sedute presente, se richiesta", "Documento di spesa con trattamento, numero sedute e costo unitario", "Per infortunio: certificazione e tempistiche da verificare sulla specifica garanzia aggiornata", "Termine di presentazione della richiesta verificato sulla guida aggiornata del fondo", "Titolo professionale del prestatore documentato, se richiesto"],
    nurse: ["Fondo o assicurazione e piano sanitario identificati", "Prestazione infermieristica e date corrispondenti alla garanzia", "Prescrizione o indicazione richiesta dalla specifica garanzia presente", "Fattura o attestazione della prestazione leggibile", "Documenti e firme richiesti dalla guida aggiornata verificati"],
  },
  practice_record_audit: {
    doctor: ["Consenso e informativa applicabili presenti", "Firme richieste presenti", "Date e cronologia coerenti", "Referti e allegati richiamati presenti", "Modifiche e integrazioni tracciate secondo procedura"],
    physio: ["Consenso e informativa applicabili presenti", "Valutazione iniziale e obiettivi documentati", "Diario di ogni seduta aggiornato", "Date, durata e sequenza delle sedute coerenti", "Valutazione finale o relazione conclusiva presente, se prevista", "Firme e allegati applicabili verificati"],
    nurse: ["Consenso e informativa applicabili presenti", "Piano assistenziale o indicazioni documentate", "Diario/registrazione delle attività aggiornato", "Date, orari e attività coerenti", "Firme, consegne e allegati applicabili verificati"],
  },
  practice_prescription_check: {
    doctor: ["Identificazione del prescrittore e firma presenti", "Quesito diagnostico presente", "Prestazione e quantità indicate", "Date e dati obbligatori coerenti", "Eventuale nota AIFA individuata e verificata su fonte aggiornata"],
    physio: ["Prescrizione leggibile e identificabile", "Quesito diagnostico o patologia indicati", "Trattamento e numero di sedute indicati, se richiesti", "Prescrittore e firma presenti", "Eventuali note o limitazioni verificate manualmente su fonte ufficiale"],
    nurse: ["Prescrizione o piano assistenziale presente e leggibile, se richiesto", "Prescrittore e firma identificabili", "Prestazione e quantità indicate", "Date e dati formali coerenti", "Dubbi su appropriatezza o indicazioni cliniche rimessi al prescrittore"],
  },
  practice_fse_readiness: {
    doctor: ["Tipologia di documento e soggetto responsabile dell'invio identificati", "Dati obbligatori e anagrafici verificati", "Formato conforme alle specifiche applicabili", "Firma digitale o altra firma richiesta verificata", "Regole di oscuramento applicabili verificate", "Scadenza e canale regionale verificati"],
    physio: ["Verificato se il professionista e il documento rientrano tra i soggetti obbligati", "Tipologia di documento e dati richiesti identificati", "Formato e firma richiesti dalla Regione verificati", "Dati anagrafici e data prestazione verificati", "Canale di trasmissione e scadenza applicabili verificati"],
    nurse: ["Verificato se il professionista e il documento rientrano tra i soggetti obbligati", "Tipologia di documento e dati richiesti identificati", "Formato e firma richiesti dalla Regione verificati", "Dati anagrafici e data prestazione verificati", "Canale di trasmissione e scadenza applicabili verificati"],
  },
  practice_studio_status: {
    doctor: ["Posizione ECM individuale e triennio verificati su Co.Ge.A.P.S.", "Soglia ECM applicabile alla polizza verificata", "Polizza, massimali e data di scadenza controllati", "Prossime scadenze professionali e amministrative annotate"],
    physio: ["Posizione ECM individuale e triennio verificati su Co.Ge.A.P.S.", "Soglia ECM applicabile alla polizza verificata", "Polizza, massimali e data di scadenza controllati", "Prossime scadenze professionali e amministrative annotate"],
    nurse: ["Posizione ECM individuale e triennio verificati su Co.Ge.A.P.S.", "Soglia ECM applicabile alla polizza verificata", "Polizza, massimali e data di scadenza controllati", "Prossime scadenze professionali e amministrative annotate"],
  },
};

const practiceLabels: Record<PracticeTask, string> = {
  practice_reimbursement_check: "Controllo rimborso",
  practice_record_audit: "Cartella clinica",
  practice_prescription_check: "Prescrizione",
  practice_fse_readiness: "Fascicolo sanitario",
  practice_studio_status: "Scadenze studio",
};

const allowedExtensions = [".pdf", ".png", ".jpg", ".jpeg", ".webp", ".heic", ".heif", ".avif", ".tif", ".tiff", ".rtf", ".txt"];

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / 1024 / 1024).toFixed(1) + " MB";
}

function daysUntil(date: string): number | null {
  if (!date) return null;
  const target = new Date(date + "T12:00:00");
  if (Number.isNaN(target.getTime())) return null;
  return Math.ceil((target.getTime() - Date.now()) / 86400000);
}

export default function ProfessionalTools({ mode, onBack, organizationId }: { mode: "documents" | "practices"; onBack: () => void; organizationId: string | null }) {
  const [profession, setProfession] = useState<Profession>("doctor");
  const [documentTask, setDocumentTask] = useState<DocumentTask>("voice_report_from_transcript");
  const [practiceTask, setPracticeTask] = useState<PracticeTask>("practice_reimbursement_check");
  const [fund, setFund] = useState("Altro fondo o assicurazione");
  const [patientLanguage, setPatientLanguage] = useState("Italiano");
  const [colleagueRole, setColleagueRole] = useState("Medico specialista");
  const [serviceDate, setServiceDate] = useState("");
  const [ecmEarned, setEcmEarned] = useState("");
  const [ecmRequired, setEcmRequired] = useState("");
  const [insuranceExpiry, setInsuranceExpiry] = useState("");
  const [nextDeadline, setNextDeadline] = useState("");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadAvailable, setUploadAvailable] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [deletingDocument, setDeletingDocument] = useState(false);
  const [uploadedDocuments, setUploadedDocuments] = useState<{ id: string; name: string; pageCount: number }[]>([]);
  const [selectedDocumentId, setSelectedDocumentId] = useState("");
  const [practiceCases, setPracticeCases] = useState<SavedPracticeCase[]>([]);
  const [practiceCasesLoading, setPracticeCasesLoading] = useState(false);
  const [practiceCaseSaving, setPracticeCaseSaving] = useState(false);
  const [practiceCaseDeleting, setPracticeCaseDeleting] = useState("");
  const [activePracticeCaseId, setActivePracticeCaseId] = useState<string | null>(null);
  const [practiceCaseError, setPracticeCaseError] = useState("");
  const [practiceCaseStatus, setPracticeCaseStatus] = useState("");
  const photoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isDocuments = mode === "documents";
  const currentDocumentTask = documentTasks.find((item) => item.id === documentTask)!;
  const currentPracticeTask = practiceTasks.find((item) => item.id === practiceTask)!;
  const checklist = useMemo(() => practiceChecklists[practiceTask][profession], [practiceTask, profession]);
  const checkedCount = checklist.filter((_, index) => checked[practiceTask + "-" + profession + "-" + index]).length;
  const ecmPercentage = ecmRequired && Number(ecmRequired) > 0 && ecmEarned !== "" ? Math.round((Number(ecmEarned) / Number(ecmRequired)) * 100) : null;
  const insuranceDays = daysUntil(insuranceExpiry);
  const nextDeadlineDays = daysUntil(nextDeadline);
  const insuranceStatus = insuranceDays === null ? "Inserisci la scadenza della polizza." : insuranceDays < 0 ? "Data di scadenza trascorsa: contatta subito l'assicuratore." : insuranceDays <= 30 ? "Polizza in scadenza tra " + insuranceDays + " giorni." : "Polizza con " + insuranceDays + " giorni alla scadenza.";
 
  useEffect(() => {
    let active = true;
    setSelectedDocumentId("");
    async function loadDocuments() {
      try {
        const { data: sessionData } = await medoraSupabase.auth.getSession();
        const accessToken = sessionData.session?.access_token;
        const query = organizationId ? "?organizationId=" + encodeURIComponent(organizationId) : "";
        const headers: HeadersInit = accessToken ? { Authorization: "Bearer " + accessToken } : {};
        const response = await fetch("/api/medora/documents" + query, { headers, cache: "no-store" });
        const payload = await response.json().catch(() => null) as {
          available?: boolean;
          documents?: { id: string; mediaType?: string; pageCount?: number | null; createdAt?: string }[];
        } | null;
        if (!active || !response.ok) return;
        setUploadAvailable(payload?.available === true);
        if (accessToken && organizationId) {
          const loadedDocuments = (payload?.documents ?? []).map((document) => {
            const format = (document.mediaType?.split("/")[1] ?? "file").toUpperCase();
            const date = document.createdAt ? new Date(document.createdAt).toLocaleDateString("it-IT") : "Data non disponibile";
            return {
              id: document.id,
              name: format + " · " + date,
              pageCount: document.pageCount ?? 1,
            };
          });
          setUploadedDocuments(loadedDocuments);
          setSelectedDocumentId((current) => current || loadedDocuments[0]?.id || "");
        } else {
          setUploadedDocuments([]);
          setSelectedDocumentId("");
        }
      } catch {
        if (active) setUploadAvailable(false);
      }
    }
    void loadDocuments();
    return () => { active = false; };
  }, [organizationId]);

  useEffect(() => {
    let active = true;
    const activeOrganizationId = organizationId;
    if (mode !== "practices" || !activeOrganizationId) {
      setPracticeCases([]);
      setActivePracticeCaseId(null);
      setPracticeCasesLoading(false);
      return () => { active = false; };
    }

    async function loadPracticeCases() {
      setPracticeCasesLoading(true);
      setPracticeCaseError("");
      try {
        const { data: sessionData, error: sessionError } = await medoraSupabase.auth.getSession();
        const accessToken = sessionData.session?.access_token;
        if (sessionError || !accessToken) throw new Error("Accedi nuovamente per caricare le pratiche salvate.");
        const response = await fetch(
          "/api/medora/practice-cases?organizationId=" + encodeURIComponent(activeOrganizationId),
          { headers: { Authorization: "Bearer " + accessToken }, cache: "no-store" },
        );
        const payload = await response.json().catch(() => null) as { cases?: SavedPracticeCase[]; error?: string } | null;
        if (!response.ok) throw new Error(payload?.error ?? "Non è stato possibile caricare le pratiche salvate.");
        if (active) setPracticeCases(payload?.cases ?? []);
      } catch (caught) {
        if (active) setPracticeCaseError(caught instanceof Error ? caught.message : "Caricamento pratiche non riuscito.");
      } finally {
        if (active) setPracticeCasesLoading(false);
      }
    }
    void loadPracticeCases();
    return () => { active = false; };
  }, [organizationId, mode]);

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;
    setError("");
    const incoming = Array.from(fileList);
    const invalid = incoming.find((file) => !allowedExtensions.some((ext) => file.name.toLowerCase().endsWith(ext)));
    if (invalid) {
      setError("Il formato di “" + invalid.name + "” non è supportato. Scegli PDF, TXT, RTF o immagini JPG, PNG, HEIC/HEIF, WebP, AVIF o TIFF.");
      if (photoInputRef.current) photoInputRef.current.value = "";
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    const tooLarge = incoming.find((file) => file.size > 15 * 1024 * 1024);
    if (tooLarge) {
      setError("“" + tooLarge.name + "” supera il limite di 15 MB per file.");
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
          headers: { Authorization: "Bearer " + accessToken },
          body: form,
          cache: "no-store",
        });
        const payload = await response.json().catch(() => null) as { error?: string; documentId?: string; extraction?: { pageCount?: number } } | null;
        if (!response.ok) throw new Error(payload?.error ?? "Caricamento non riuscito.");
        if (!payload?.documentId) throw new Error("Il server non ha restituito l'identificativo del documento.");
        completed += 1;
        setUploadedDocuments((current) => [...current, { id: payload.documentId!, name: file.name, pageCount: payload.extraction?.pageCount ?? 1 }]);
        setSelectedDocumentId(payload.documentId);
        setFiles((current) => current.filter((item) => item !== file));
        setUploadStatus(completed + " di " + files.length + " file: antivirus superato e testo estratto in area privata.");
      }
      setUploadStatus("Completato: " + completed + " file controllati e testo estratto. Seleziona un documento qui sotto per inviarlo all’attività AI.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Caricamento non riuscito. Riprova più tardi.");
    } finally {
      setUploading(false);
    }
  }

  function toggleChecklist(index: number) {
    const key = practiceTask + "-" + profession + "-" + index;
    setChecked((current) => ({ ...current, [key]: !current[key] }));
  }

  function startNewPracticeCase() {
    setActivePracticeCaseId(null);
    setChecked({});
    setPracticeCaseError("");
    setPracticeCaseStatus("Nuova pratica: seleziona le verifiche da completare e salva.");
  }

  function openPracticeCase(item: SavedPracticeCase) {
    setPracticeTask(item.task);
    setProfession(item.profession);
    setSelectedDocumentId(item.document_id ?? "");
    setChecked(Object.fromEntries(item.checked_items.map((index) => [
      item.task + "-" + item.profession + "-" + index,
      true,
    ])));
    setActivePracticeCaseId(item.id);
    setPracticeCaseError("");
    setPracticeCaseStatus("Pratica caricata. Puoi aggiornare le verifiche e salvare le modifiche.");
  }

  async function savePracticeCase() {
    if (!organizationId || isDocuments || practiceCaseSaving) return;
    setPracticeCaseSaving(true);
    setPracticeCaseError("");
    setPracticeCaseStatus("");
    try {
      const { data: sessionData, error: sessionError } = await medoraSupabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (sessionError || !accessToken) throw new Error("Accedi nuovamente per salvare la pratica.");
      const checkedItems = checklist
        .map((_, index) => checked[practiceTask + "-" + profession + "-" + index] ? index : null)
        .filter((index): index is number => index !== null);
      const body = {
        organizationId,
        task: practiceTask,
        profession,
        status: checkedItems.length === checklist.length ? "completed" : "in_progress",
        checkedItems,
        documentId: selectedDocumentId || null,
      };
      const path = activePracticeCaseId
        ? "/api/medora/practice-cases/" + encodeURIComponent(activePracticeCaseId) + "?organizationId=" + encodeURIComponent(organizationId)
        : "/api/medora/practice-cases?organizationId=" + encodeURIComponent(organizationId);
      const response = await fetch(path, {
        method: activePracticeCaseId ? "PATCH" : "POST",
        headers: { Authorization: "Bearer " + accessToken, "content-type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as { case?: SavedPracticeCase; error?: string } | null;
      if (!response.ok || !payload?.case) {
        if (response.status === 403) throw new Error("Il tuo ruolo non consente di salvare o modificare pratiche in questo studio.");
        throw new Error(payload?.error ?? "Salvataggio della pratica non riuscito.");
      }
      const saved = payload.case;
      setPracticeCases((current) => [saved, ...current.filter((item) => item.id !== saved.id)].slice(0, 100));
      setActivePracticeCaseId(saved.id);
      setPracticeCaseStatus(saved.status === "completed" ? "Pratica salvata come completata." : "Pratica salvata. Puoi riprendere il lavoro in seguito.");
    } catch (caught) {
      setPracticeCaseError(caught instanceof Error ? caught.message : "Salvataggio della pratica non riuscito.");
    } finally {
      setPracticeCaseSaving(false);
    }
  }

  async function deletePracticeCase(item: SavedPracticeCase) {
    if (!organizationId || practiceCaseDeleting) return;
    const confirmed = window.confirm("Eliminare questa pratica e la relativa checklist salvata? Il documento collegato non verrà eliminato.");
    if (!confirmed) return;
    setPracticeCaseDeleting(item.id);
    setPracticeCaseError("");
    setPracticeCaseStatus("");
    try {
      const { data: sessionData, error: sessionError } = await medoraSupabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (sessionError || !accessToken) throw new Error("Accedi nuovamente per eliminare la pratica.");
      const response = await fetch(
        "/api/medora/practice-cases/" + encodeURIComponent(item.id) + "?organizationId=" + encodeURIComponent(organizationId),
        { method: "DELETE", headers: { Authorization: "Bearer " + accessToken }, cache: "no-store" },
      );
      const payload = await response.json().catch(() => null) as { error?: string; deleted?: boolean } | null;
      if (!response.ok || payload?.deleted !== true) {
        if (response.status === 403) throw new Error("Il tuo ruolo non consente di eliminare pratiche.");
        throw new Error(payload?.error ?? "Eliminazione della pratica non riuscita.");
      }
      setPracticeCases((current) => current.filter((entry) => entry.id !== item.id));
      if (activePracticeCaseId === item.id) startNewPracticeCase();
      setPracticeCaseStatus("Pratica eliminata.");
    } catch (caught) {
      setPracticeCaseError(caught instanceof Error ? caught.message : "Eliminazione della pratica non riuscita.");
    } finally {
      setPracticeCaseDeleting("");
    }
  }

  async function deleteSelectedDocument() {
    if (!organizationId || !selectedDocumentId || deletingDocument) return;
    const selected = uploadedDocuments.find((item) => item.id === selectedDocumentId);
    if (!selected) return;
    const confirmed = window.confirm(
      "Eliminare definitivamente questo documento, le versioni paziente e i file privati? Tutti i QR e le sessioni paziente collegati verranno revocati."
    );
    if (!confirmed) return;

    setDeletingDocument(true);
    setError("");
    setUploadStatus("");
    try {
      const { data: sessionData, error: sessionError } = await medoraSupabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (sessionError || !accessToken) throw new Error("Accedi nuovamente al tuo account per eliminare il documento.");
      const response = await fetch(
        "/api/medora/documents/" + encodeURIComponent(selectedDocumentId) + "?organizationId=" + encodeURIComponent(organizationId),
        { method: "DELETE", headers: { Authorization: "Bearer " + accessToken }, cache: "no-store" },
      );
      const payload = await response.json().catch(() => null) as { error?: string; deleted?: boolean } | null;
      if (!response.ok || payload?.deleted !== true) throw new Error(payload?.error ?? "Non è stato possibile eliminare il documento.");
      const remaining = uploadedDocuments.filter((item) => item.id !== selectedDocumentId);
      setUploadedDocuments(remaining);
      setSelectedDocumentId(remaining[0]?.id ?? "");
      const linkedCases = practiceCases.filter((item) => item.document_id === selectedDocumentId);
      setPracticeCases((current) => current.filter((item) => item.document_id !== selectedDocumentId));
      if (linkedCases.some((item) => item.id === activePracticeCaseId)) startNewPracticeCase();
      setUploadStatus("Documento eliminato. I QR, le sessioni paziente e le pratiche collegate sono stati revocati o rimossi.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Eliminazione non riuscita. Riprova.");
    } finally {
      setDeletingDocument(false);
    }
  }

  const selectedProfessionLabel = profession === "nurse" ? "infermiere" : profession === "physio" ? "fisioterapista" : "medico";
  const contextPrefix = isDocuments
    ? documentTask === "patient_instruction_sheet" ? "Lingua scelta dal professionista: " + patientLanguage + ". Prepara una bozza in questa lingua." : ""
    : "Professione selezionata: " + selectedProfessionLabel + ". " + (
        practiceTask === "practice_reimbursement_check" ? "Fondo o assicurazione selezionata: " + fund + ". Verifica esclusivamente i requisiti di questa opzione e segnala quando serve la guida aggiornata."
          : practiceTask === "practice_fse_readiness" ? "Data della prestazione: " + (serviceDate || "non indicata") + ". Non applicare termini generali: verifica il testo ufficiale vigente, il tipo di documento, il soggetto responsabile e le regole regionali pertinenti."
            : practiceTask === "practice_studio_status" ? "Crediti ECM acquisiti: " + (ecmEarned || "non indicati") + "; fabbisogno individuale: " + (ecmRequired || "non indicato") + "; data scadenza polizza: " + (insuranceExpiry || "non indicata") + "; prossima scadenza: " + (nextDeadline || "non indicata") + "; percentuale calcolata: " + (ecmPercentage === null ? "non disponibile" : ecmPercentage + "%") + ". Indicatore orientativo, non certificazione assicurativa."
              : ""
      );
  const selectedAiTask: MedoraAiTask = isDocuments ? documentTask : practiceTask;

  return (
    <div className="medora-content tool-content professional-tool-content">
      <button className="back-link" type="button" onClick={onBack}>← Torna all’inizio</button>
      <div className="tool-intro">
        <span className="eyebrow-small">{isDocuments ? "CINQUE STRUMENTI PER RISPARMIARE TEMPO" : "CINQUE CONTROLLI PER RIDURRE LE OMISSIONI"}</span>
        <h1>{isDocuments ? "Documenti AI" : "Controllo pratiche"}</h1>
        <p>{isDocuments ? "Scegli il lavoro da svolgere: prepara relazioni, riepiloga referti, confronta percorsi e comunica in modo più chiaro." : "Individua i documenti mancanti, controlla i requisiti e tieni sotto controllo le scadenze dello studio."}</p>
      </div>

      <section className={"pro-workspace " + (isDocuments ? "documents-workspace" : "practices-workspace")} aria-label={isDocuments ? "I cinque strumenti Documenti AI" : "I cinque controlli pratiche"}>
        {!isDocuments && (
          <div className="pro-step">
            <div className="pro-step-heading"><span className="pro-step-number">1</span><div><h2>Tipo di studio</h2><p>Adattiamo le verifiche al lavoro del medico o del fisioterapista.</p></div></div>
            <div className="pro-choice-grid pro-profession-grid">
              <button type="button" className={profession === "doctor" ? "pro-choice selected" : "pro-choice"} aria-pressed={profession === "doctor"} onClick={() => { setProfession("doctor"); setChecked({}); setActivePracticeCaseId(null); setPracticeCaseStatus(""); }}>
                <span className="pro-choice-icon">MD</span><span><b>Studio medico</b><small>Medico e ambulatorio</small></span><span className="pro-choice-check">{profession === "doctor" ? "✓" : ""}</span>
              </button>
              <button type="button" className={profession === "physio" ? "pro-choice selected" : "pro-choice"} aria-pressed={profession === "physio"} onClick={() => { setProfession("physio"); setChecked({}); setActivePracticeCaseId(null); setPracticeCaseStatus(""); }}>
                <span className="pro-choice-icon">F</span><span><b>Studio di fisioterapia</b><small>Fisioterapista e riabilitazione</small></span><span className="pro-choice-check">{profession === "physio" ? "✓" : ""}</span>
              </button>
              <button type="button" className={profession === "nurse" ? "pro-choice selected" : "pro-choice"} aria-pressed={profession === "nurse"} onClick={() => { setProfession("nurse"); setChecked({}); setActivePracticeCaseId(null); setPracticeCaseStatus(""); }}>
                <span className="pro-choice-icon">N</span><span><b>Studio infermieristico</b><small>Infermiere e assistenza territoriale</small></span><span className="pro-choice-check">{profession === "nurse" ? "✓" : ""}</span>
              </button>
            </div>
          </div>
        )}

        <div className="pro-step">
          <div className="pro-step-heading"><span className="pro-step-number">{isDocuments ? "1" : "2"}</span><div><h2>{isDocuments ? "Che cosa devi fare?" : "Quale controllo vuoi eseguire?"}</h2><p>Queste sono le sole attività disponibili in questa sezione.</p></div></div>
          <div className="pro-task-grid">
            {(isDocuments ? documentTasks : practiceTasks).map((item, index) => (
              <button key={item.id} type="button" className={(isDocuments ? documentTask === item.id : practiceTask === item.id) ? "pro-task selected" : "pro-task"} aria-pressed={isDocuments ? documentTask === item.id : practiceTask === item.id} onClick={() => { if (isDocuments) setDocumentTask(item.id as DocumentTask); else { setPracticeTask(item.id as PracticeTask); setChecked({}); setActivePracticeCaseId(null); setPracticeCaseStatus(""); } }}>
                <span className="pro-task-index">0{index + 1}</span><b>{item.title}</b><small>{item.description}</small>
              </button>
            ))}
          </div>
        </div>

        {!isDocuments && (
          <div className="pro-step">
            <div className="pro-step-heading"><span className="pro-step-number">3</span><div><h2>{practiceLabels[practiceTask]}</h2><p>Spunta i punti verificati direttamente. I risultati automatici restano da confermare.</p></div></div>
            {practiceTask === "practice_reimbursement_check" && <label className="agenda-field">Fondo o assicurazione
              <select value={fund} onChange={(event) => setFund(event.target.value)}><option>Fondo Est</option><option>Altro fondo o assicurazione</option></select>
            </label>}
            {practiceTask === "practice_fse_readiness" && <label className="agenda-field">Data della prestazione
              <input type="date" value={serviceDate} onChange={(event) => setServiceDate(event.target.value)} />
              <small>Non applichiamo scadenze generiche. Verifica il testo ufficiale vigente, l'applicabilità al soggetto e al documento e le eventuali regole regionali; allega la fonte per il controllo AI.</small>
            </label>}
            {practiceTask === "practice_studio_status" && <div className="pro-studio-status-inputs">
              <div className="agenda-field-row">
                <label className="agenda-field">Crediti ECM acquisiti nel triennio precedente<input type="number" min="0" value={ecmEarned} onChange={(event) => setEcmEarned(event.target.value)} placeholder="Es. 90" /></label>
                <label className="agenda-field">Fabbisogno individuale del triennio precedente<input type="number" min="1" value={ecmRequired} onChange={(event) => setEcmRequired(event.target.value)} placeholder="Es. 150" /></label>
              </div>
              <label className="agenda-field">Scadenza polizza<input type="date" value={insuranceExpiry} onChange={(event) => setInsuranceExpiry(event.target.value)} /></label>
              <label className="agenda-field">Prossima scadenza dello studio<input type="date" value={nextDeadline} onChange={(event) => setNextDeadline(event.target.value)} /></label>
              <div className="pro-checklist">
                <div className="pro-check-item"><b>ECM: {ecmPercentage === null ? "Da completare" : ecmPercentage + "%"}</b><span>{ecmPercentage === null ? "Inserisci i crediti acquisiti e il fabbisogno individuale." : "Percentuale calcolata sui valori inseriti. Verifica obbligo, esoneri, triennio e soglia prevista dalla tua polizza."}</span></div>
                <div className="pro-check-item"><b>Polizza</b><span className={insuranceDays === null ? "" : insuranceDays < 0 ? "risk-red" : insuranceDays <= 30 ? "risk-yellow" : "risk-green"}>{insuranceStatus}</span></div><div className="pro-check-item"><b>Prossima scadenza</b><span className={nextDeadlineDays === null ? "" : nextDeadlineDays < 0 ? "risk-red" : nextDeadlineDays <= 30 ? "risk-yellow" : "risk-green"}>{nextDeadlineDays === null ? "Inserisci una data per ricevere un promemoria." : nextDeadlineDays < 0 ? "Scadenza trascorsa da " + Math.abs(nextDeadlineDays) + " giorni." : "Scade tra " + nextDeadlineDays + " giorni."}</span></div>
              </div>
              <p className="pro-checklist-footnote">La percentuale è un calcolo sui dati inseriti, non certifica l'assolvimento dell'obbligo ECM. Verifica Co.Ge.A.P.S., esoneri, triennio e condizioni contrattuali della polizza.</p>
            </div>}
            <div className="pro-checklist-summary"><b>{checkedCount} di {checklist.length} verifiche segnate</b><span>{Math.round((checkedCount / checklist.length) * 100)}%</span></div>
            <div className="pro-progress"><span style={{ width: (checkedCount / checklist.length) * 100 + "%" }} /></div>
            <div className="pro-checklist">{checklist.map((item, index) => {
              const key = practiceTask + "-" + profession + "-" + index;
              return <label className="pro-check-item" key={key}><input type="checkbox" checked={!!checked[key]} onChange={() => toggleChecklist(index)} /><span>{item}</span></label>;
            })}</div>
            <p className="pro-checklist-footnote">I requisiti effettivi dipendono da prestazione, fondo, Regione, ruolo del professionista e regole aggiornate. Le caselle spuntate non certificano la conformità.</p>
            <div className="pro-practice-save">
              <div>
                <b>{activePracticeCaseId ? "Pratica salvata selezionata" : "Salva questa pratica"}</b>
                <small>Vengono salvati solo attività, professione, documento collegato e caselle spuntate. Il testo sanitario e la risposta AI non vengono archiviati qui.</small>
              </div>
              <button type="button" className="pro-upload-submit" onClick={savePracticeCase} disabled={!organizationId || practiceCaseSaving}>
                {practiceCaseSaving ? "Salvataggio…" : activePracticeCaseId ? "Aggiorna pratica" : "Salva pratica"}
              </button>
              {activePracticeCaseId && <button type="button" className="back-link" onClick={startNewPracticeCase} disabled={practiceCaseSaving}>Nuova pratica</button>}
            </div>
            {practiceCaseStatus && <p className="pro-upload-success" role="status">{practiceCaseStatus}</p>}
            {practiceCaseError && <p className="pro-error" role="alert">{practiceCaseError}</p>}
            <div className="pro-saved-cases">
              <div className="pro-step-heading"><div><h3>Pratiche salvate</h3><p>Ultime 100 pratiche dello studio, senza contenuti clinici o testo AI.</p></div></div>
              {practiceCasesLoading ? <p>Caricamento pratiche…</p> : practiceCases.length === 0 ? <p>Nessuna pratica salvata per questo studio.</p> : practiceCases.map((item) => {
                const total = practiceChecklists[item.task][item.profession].length;
                const professionLabel = item.profession === "nurse" ? "Infermiere" : item.profession === "physio" ? "Fisioterapista" : "Medico";
                return (
                  <div className="pro-saved-case" key={item.id}>
                    <div>
                      <b>{practiceLabels[item.task]}</b>
                      <small>{professionLabel} · {new Date(item.updated_at).toLocaleString("it-IT")} · {item.checked_items.length}/{total} verifiche</small>
                      <small>{item.document_id ? "Documento collegato" : "Nessun documento collegato"} · {item.status === "completed" ? "Completata" : "In corso"}</small>
                    </div>
                    <div className="pro-saved-case-actions">
                      <button type="button" className="back-link" onClick={() => openPracticeCase(item)}>Apri</button>
                      <button type="button" className="back-link" onClick={() => deletePracticeCase(item)} disabled={practiceCaseDeleting === item.id}>
                        {practiceCaseDeleting === item.id ? "Eliminazione…" : "Elimina"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="pro-step">
          <div className="pro-step-heading"><span className="pro-step-number">{isDocuments ? "2" : "4"}</span><div><h2>{isDocuments ? "Aggiungi il materiale" : "Aggiungi i documenti o il testo da verificare"}</h2><p>{isDocuments ? currentDocumentTask.inputHint : currentPracticeTask.inputHint}. Puoi selezionare foto o file: dopo il controllo antivirus il testo viene estratto e conservato in area privata.</p></div></div>
          <div className="pro-privacy-notice" role="note"><b>Protezione dei documenti</b><p>Il file passa prima dal controllo antivirus e poi dall’estrazione privata del testo. Il contenuto resta nello spazio riservato allo studio e viene letto dal server solo quando selezioni il documento per l’elaborazione AI. Usa dati reali soltanto dopo le verifiche privacy, contrattuali e di sicurezza dello studio.</p></div>
          <input ref={photoInputRef} className="hidden-input" type="file" multiple accept="image/*" capture="environment" onChange={(event) => addFiles(event.target.files)} />
          <input ref={fileInputRef} className="hidden-input" type="file" multiple accept=".pdf,.rtf,.txt" onChange={(event) => addFiles(event.target.files)} />
          <div className="pro-upload-choices">
            <button type="button" className="pro-upload-choice" onClick={() => photoInputRef.current?.click()}><span className="pro-upload-icon">▧</span><b>Carica una foto</b><small>Scatta una foto o scegline una</small></button>
            <button type="button" className="pro-upload-choice" onClick={() => fileInputRef.current?.click()}><span className="pro-upload-icon">↑</span><b>Inserisci un file</b><small>PDF, TXT o RTF · massimo 15 MB</small></button>
          </div>
          {error && <p className="pro-error" role="alert">{error}</p>}
          {files.length > 0 && <div className="pro-file-list" aria-live="polite">{files.map((file, index) => <div className="pro-file" key={file.name + "-" + file.lastModified + "-" + index}><span className="pro-file-icon">FILE</span><span className="pro-file-name"><b>{file.name}</b><small>{formatSize(file.size)}</small></span><button type="button" onClick={() => removeFile(index)} aria-label={"Rimuovi " + file.name} disabled={uploading}>Rimuovi</button></div>)}</div>}
          <button type="button" className="pro-upload-submit" onClick={uploadSelectedFiles} disabled={!organizationId || !uploadAvailable || files.length === 0 || uploading}>{uploading ? "Caricamento e scansione in corso…" : "Carica e verifica i file"}</button>
          {!organizationId && <p className="pro-upload-hint">Accedi e seleziona uno studio per caricare i documenti.</p>}
          {organizationId && !uploadAvailable && <p className="pro-upload-hint" role="status">Caricamento non attivo: lo studio deve collegare il servizio antivirus privato e completare le verifiche di sicurezza.</p>}
          {uploadStatus && <p className="pro-upload-success" role="status">{uploadStatus}</p>}
          {uploadedDocuments.length > 0 && <label className="agenda-field">Documento da usare nell’attività AI
            <select value={selectedDocumentId} onChange={(event) => setSelectedDocumentId(event.target.value)}>
              <option value="">Nessun documento selezionato</option>
              {uploadedDocuments.map((document) => <option key={document.id} value={document.id}>{document.name} · {document.pageCount} {document.pageCount === 1 ? "pagina" : "pagine"}</option>)}
            </select>
            <small>Il testo viene recuperato dal server solo dopo una nuova verifica dei permessi sullo studio.</small>
          </label>}
          {uploadedDocuments.length > 0 && selectedDocumentId && (
            <div className="pro-document-delete">
              <button type="button" className="back-link" onClick={deleteSelectedDocument} disabled={deletingDocument || uploading}>
                {deletingDocument ? "Eliminazione in corso…" : "Elimina documento selezionato"}
              </button>
              <small>L'eliminazione rimuove i file privati e revoca i QR e le sessioni paziente collegati.</small>
            </div>
          )}
        </div>

        {isDocuments && documentTask === "colleague_letter_draft" && <label className="agenda-field">Destinatario della lettera (scelto dal professionista)<select value={colleagueRole} onChange={(event) => setColleagueRole(event.target.value)}><option>Medico di medicina generale</option><option>Medico specialista</option><option>Fisioterapista</option><option>Altro professionista sanitario</option></select></label>}

        {isDocuments && documentTask === "patient_instruction_sheet" && <label className="agenda-field">Lingua del foglio (scelta dal professionista)
          <select value={patientLanguage} onChange={(event) => setPatientLanguage(event.target.value)}>{languages.map((language) => <option key={language}>{language}</option>)}</select>
        </label>}

        <MedoraAiPanel
          organizationId={organizationId}
          task={selectedAiTask}
          targetLanguage={isDocuments && documentTask === "patient_instruction_sheet" ? patientLanguage : undefined}
          targetLanguageCode={isDocuments && documentTask === "patient_instruction_sheet" ? languageCodes[patientLanguage] : undefined}
          contextPrefix={contextPrefix + (isDocuments && documentTask === "colleague_letter_draft" ? " Destinatario della lettera: " + colleagueRole + "." : "")}
          selectedDocumentId={selectedDocumentId || undefined}
          voiceInput={isDocuments && documentTask === "voice_report_from_transcript"}
          title={isDocuments ? currentDocumentTask.title : currentPracticeTask.title}
        />

        <div className="pro-status-note">
          <b>{isDocuments ? "Revisione del professionista obbligatoria" : "Verifica umana e fonti aggiornate obbligatorie"}</b>
          <p>{isDocuments
            ? "L'assistente prepara bozze e riepiloghi dal testo inserito o dal documento privato selezionato. Per i PDF e le immagini il testo estratto mantiene i riferimenti alle pagine originali. Correggi ogni risultato e firma solo dopo averlo verificato."
            : "L'assistente confronta il testo inserito con i controlli indicati. Non certifica la completezza legale o clinica, non determina l'appropriatezza prescrittiva, non garantisce il rimborso e non invia documenti al Fascicolo sanitario. Per requisiti e scadenze fa fede la fonte ufficiale aggiornata."}
          </p>
        </div>
      </section>
    </div>
  );
}
