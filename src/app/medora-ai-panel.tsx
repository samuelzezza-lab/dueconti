"use client";

import { useEffect, useRef, useState } from "react";
import { medoraSupabase } from "@/lib/medora-client";

export type MedoraAiTask =
  | "voice_report_from_transcript"
  | "patient_history_summary"
  | "physio_cycle_report"
  | "colleague_letter_draft"
  | "patient_instruction_sheet"
  | "practice_reimbursement_check"
  | "practice_record_audit"
  | "practice_prescription_check"
  | "practice_fse_readiness"
  | "practice_studio_status"
  | "patient_communication_translation";

export default function MedoraAiPanel({
  organizationId,
  task,
  targetLanguage,
  contextPrefix,
  selectedDocumentId,
  targetLanguageCode,
  onPatientVersionSaved,
  voiceInput = false,
  title = "Elabora il testo con l'assistente",
}: {
  organizationId: string | null;
  task: MedoraAiTask;
  targetLanguage?: string;
  contextPrefix?: string;
  selectedDocumentId?: string;
  targetLanguageCode?: string;
  onPatientVersionSaved?: () => void;
  voiceInput?: boolean;
  title?: string;
}) {
  const [text, setText] = useState("");
  const [sessionToken, setSessionToken] = useState("");
  const [loadingSession, setLoadingSession] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceAvailable, setVoiceAvailable] = useState(false);
  const [transcriptionNote, setTranscriptionNote] = useState("");
  const [patientApprovalConfirmed, setPatientApprovalConfirmed] = useState(false);
  const [savingVersion, setSavingVersion] = useState(false);
  const [approvedVersionNote, setApprovedVersionNote] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);


  useEffect(() => {
    let active = true;
    medoraSupabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSessionToken(data.session?.access_token ?? "");
        setLoadingSession(false);
      }
    }).catch(() => {
      if (active) {
        setError("Non riesco a verificare l'accesso. Accedi di nuovo e riprova.");
        setLoadingSession(false);
      }
    });
    const { data: listener } = medoraSupabase.auth.onAuthStateChange((_event, session) => {
      setSessionToken(session?.access_token ?? "");
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
      if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
      if (recorderRef.current?.state === "recording") {
        recorderRef.current.onstop = null;
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    if (!voiceInput) return;
    let active = true;
    setVoiceAvailable(false);
    fetch("/api/medora/voice/transcribe", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null) as { available?: boolean } | null;
        if (active && response.ok) setVoiceAvailable(payload?.available === true);
      })
      .catch(() => { if (active) setVoiceAvailable(false); });
    return () => { active = false; };
  }, [voiceInput]);

  async function startRecording() {
    setError("");
    setTranscriptionNote("");
    setAudioBlob(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Questo browser non supporta la registrazione audio. Puoi incollare una trascrizione.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;
      const candidates = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"];
      const mimeType = candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setAudioBlob(blob);
        setIsRecording(false);
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
        recordingTimerRef.current = null;
      };
      recorderRef.current = recorder;
      recorder.start(1000);
      setIsRecording(true);
      recordingTimerRef.current = setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 300_000);
    } catch {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setError("Non riesco ad accedere al microfono. Controlla i permessi del browser e riprova.");
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }

  async function transcribeAudio() {
    if (!audioBlob || !organizationId || !sessionToken || transcribing) return;
    if (audioBlob.size > 25 * 1024 * 1024) {
      setError("La registrazione supera il limite di 25 MB.");
      return;
    }
    setError("");
    setTranscribing(true);
    try {
      const mediaType = (audioBlob.type || "audio/webm").split(";")[0].toLowerCase();
      const response = await fetch("/api/medora/voice/transcribe", {
        method: "POST",
        headers: {
          authorization: `Bearer ${sessionToken}`,
          "content-type": mediaType,
          "x-organization-id": organizationId,
        },
        body: audioBlob,
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as { text?: string; language?: string; error?: string } | null;
      if (!response.ok || !payload?.text) {
        if (response.status === 401) throw new Error("La sessione è scaduta. Accedi di nuovo.");
        if (response.status === 403) throw new Error("Non hai i permessi per trascrivere per questo studio.");
        if (response.status === 503) throw new Error("Il servizio di trascrizione privata non è ancora configurato o non è disponibile.");
        throw new Error("Non è stato possibile trascrivere l'audio. Prova con una registrazione più breve.");
      }
      setText(payload.text);
      setAudioBlob(null);
      setTranscriptionNote("Trascrizione pronta (" + (payload.language || "lingua rilevata") + "). Rileggi e correggi nomi, date e termini prima di elaborare.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Trascrizione non riuscita.");
    } finally {
      setTranscribing(false);
    }
  }

  useEffect(() => {
    setResult("");
    setPatientApprovalConfirmed(false);
    setApprovedVersionNote("");
    setError("");
  }, [task, selectedDocumentId, targetLanguageCode]);

  async function approvePatientVersion() {
    if (!organizationId || !selectedDocumentId || !targetLanguageCode || !sessionToken || !result.trim() || result.length > 20_000 || !patientApprovalConfirmed || savingVersion) return;
    setSavingVersion(true);
    setError("");
    setApprovedVersionNote("");
    try {
      const response = await fetch("/api/medora/qr-shares/versions", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          organizationId,
          documentId: selectedDocumentId,
          language: targetLanguageCode,
          content: result,
          humanApproved: true,
        }),
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as { versionNumber?: number; error?: string } | null;
      if (!response.ok || !payload || typeof payload.versionNumber !== "number") {
        if (response.status === 401) throw new Error("La sessione è scaduta. Accedi di nuovo.");
        if (response.status === 403) throw new Error("Solo il titolare, l'amministratore o il professionista possono approvare il testo.");
        if (response.status === 409) throw new Error("Il documento non è pronto: verifica antivirus ed estrazione OCR.");
        throw new Error(payload?.error ?? "Non è stato possibile salvare la versione approvata.");
      }
      setApprovedVersionNote("Versione " + payload.versionNumber + " salvata in area privata. Ora è disponibile nel Portale Paziente per creare il QR monouso.");
      setPatientApprovalConfirmed(false);
      onPatientVersionSaved?.();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Approvazione non riuscita.");
    } finally {
      setSavingVersion(false);
    }
  }

  async function submit() {
    setError("");
    setResult("");
    setPatientApprovalConfirmed(false);
    setApprovedVersionNote("");
    if (!organizationId) {
      setError("Prima accedi e seleziona lo studio dall'Area personale.");
      return;
    }
    if (!sessionToken) {
      setError("Per usare questo strumento devi accedere al tuo account.");
      return;
    }
    const content = [contextPrefix?.trim(), text.trim()].filter(Boolean).join("\n\n");
    if (!text.trim() && !selectedDocumentId && task !== "practice_studio_status") {
      setError("Carica un documento oppure inserisci il testo da elaborare.");
      return;
    }
    if (content.length > 30_000) {
      setError("Il testo supera il limite di 30.000 caratteri.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/medora/ai", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          task,
          organizationId,
          content,
          ...(selectedDocumentId ? { documentId: selectedDocumentId } : {}),
          ...(["patient_communication_translation", "patient_instruction_sheet"].includes(task) && targetLanguage ? { targetLanguage } : {}),
        }),
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as { text?: string; error?: string; humanReviewRequired?: boolean } | null;
      if (!response.ok || !payload?.text) {
        const reason = payload?.error;
        if (response.status === 401) throw new Error("La sessione è scaduta. Accedi di nuovo.");
        if (response.status === 403) throw new Error("Il tuo account non ha i permessi necessari per questo studio.");
        if (response.status === 503 && reason === "ai_not_configured") throw new Error("Il servizio AI privato dello studio non è ancora configurato. Nessun testo è stato elaborato.");
        if (response.status === 503) throw new Error("Il servizio non è disponibile. Nessun testo è stato elaborato.");
        throw new Error("Non è stato possibile elaborare il testo. Controlla il contenuto e riprova.");
      }
      setResult(payload.text);
      setPatientApprovalConfirmed(false);
      setApprovedVersionNote("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Servizio temporaneamente non disponibile.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="medora-ai-panel" aria-labelledby="medora-ai-panel-title">
      <div className="medora-ai-panel-heading">
        <div>
          <span className="eyebrow-small">ASSISTENTE SANITÀ360</span>
          <h2 id="medora-ai-panel-title">{title}</h2>
          <p>Puoi usare il documento privato selezionato qui sopra oppure incollare un testo. Il testo OCR viene recuperato dal server senza esporre link pubblici.</p>
        </div>
      </div>
      <div className="pro-privacy-notice" role="note">
        <b>Ambiente da configurare e verificare</b>
        <p>Il testo viene inviato solo al modello privato configurato dallo studio. Fino alla verifica dei contratti, delle misure privacy e della configurazione del servizio, usa esclusivamente contenuti fittizi e senza dati personali o sanitari reali.</p>
      </div>
      <label className="medora-ai-input-label" htmlFor="medora-ai-source">{voiceInput ? "Trascrizione del vocale o testo della relazione" : selectedDocumentId ? "Note aggiuntive (facoltative)" : "Testo da elaborare"}</label>
      {voiceInput && (voiceAvailable ? <div className="medora-ai-actions">
        <p className="medora-ai-hint">Registra fino a 5 minuti. L'audio (massimo 25 MB) viene inviato solo al trascrittore privato configurato dallo studio e cancellato al termine; la trascrizione resta modificabile prima dell'uso.</p>
        <button type="button" className="account-live-primary" onClick={isRecording ? stopRecording : startRecording} disabled={transcribing || loadingSession || !organizationId || !sessionToken}>
          {isRecording ? "Interrompi registrazione" : "Registra voce"}
        </button>
        {audioBlob && <button type="button" className="back-link" onClick={transcribeAudio} disabled={transcribing || !organizationId || loadingSession || !sessionToken}>
          {transcribing ? "Trascrizione privata in corso…" : "Trascrivi registrazione"}
        </button>}
      </div> : <p className="medora-ai-hint" role="status">Il trascrittore privato non è ancora collegato a questo ambiente. Puoi incollare una trascrizione qui sotto; la registrazione si attiverà quando il servizio sarà distribuito e verificato.</p>)}
      {transcriptionNote && <p className="medora-ai-hint" role="status">{transcriptionNote}</p>}
      <textarea
        id="medora-ai-source"
        className="medora-ai-textarea"
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={30_000}
        rows={7}
        placeholder={voiceInput ? "Incolla o correggi qui la trascrizione. Verifica nomi, date e termini prima di elaborare…" : selectedDocumentId ? "Aggiungi eventuali note o istruzioni per l'elaborazione…" : "Incolla qui il testo da controllare o rielaborare…"}
        disabled={busy}
      />
      <div className="medora-ai-actions">
        <span>{text.length.toLocaleString("it-IT")} / 30.000 caratteri</span>
        <button type="button" className="account-live-primary" onClick={submit} disabled={busy || loadingSession}>
          {loadingSession ? "Verifica accesso…" : busy ? "Elaborazione…" : "Avvia elaborazione"}
        </button>
      </div>
      {!organizationId && <p className="medora-ai-hint">Accedi e seleziona uno studio per abilitare l'elaborazione.</p>}
      {error && <p className="pro-error" role="alert">{error}</p>}
      {result && (
        <div className="medora-ai-result" aria-live="polite">
          <div className="medora-ai-result-heading"><b>Risultato da verificare</b><span>Revisione umana obbligatoria</span></div>
          {["patient_instruction_sheet", "patient_communication_translation"].includes(task) ? (
            <textarea
              className="medora-ai-textarea"
              value={result}
              onChange={(event) => {
                setResult(event.target.value);
                setPatientApprovalConfirmed(false);
                setApprovedVersionNote("");
              }}
              rows={10}
              maxLength={20_000}
              aria-label="Testo per il paziente da verificare e approvare"
            />
          ) : <pre>{result}</pre>}
          {["patient_instruction_sheet", "patient_communication_translation"].includes(task) && <p className="medora-ai-hint">{result.length.toLocaleString("it-IT")} / 20.000 caratteri</p>}
          <button type="button" className="back-link" onClick={() => navigator.clipboard.writeText(result).catch(() => setError("Non è stato possibile copiare il risultato."))}>Copia risultato</button>
          {["patient_instruction_sheet", "patient_communication_translation"].includes(task) && (
            selectedDocumentId && targetLanguageCode ? <div className="medora-ai-actions">
              <label className="medora-ai-hint">
                <input
                  type="checkbox"
                  checked={patientApprovalConfirmed}
                  onChange={(event) => setPatientApprovalConfirmed(event.target.checked)}
                  disabled={savingVersion}
                />
                Ho letto e verificato il testo, inclusi nomi, dosaggi, date e indicazioni. Approvo questa versione per il paziente.
              </label>
              <button type="button" className="account-live-primary" onClick={approvePatientVersion} disabled={!patientApprovalConfirmed || savingVersion || !sessionToken || result.length > 20_000}>
                {savingVersion ? "Salvataggio…" : "Approva e salva versione per QR"}
              </button>
            </div> : <p className="medora-ai-hint">Per salvare una versione da condividere con QR, seleziona prima un documento caricato e una lingua scelta dal professionista.</p>
          )}
          {approvedVersionNote && <p className="medora-ai-hint" role="status">{approvedVersionNote}</p>}
        </div>
      )}
    </section>
  );
}
