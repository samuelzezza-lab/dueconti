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
  voiceInput = false,
  title = "Elabora il testo con l'assistente",
}: {
  organizationId: string | null;
  task: MedoraAiTask;
  targetLanguage?: string;
  contextPrefix?: string;
  voiceInput?: boolean;
  title?: string;
}) {
  const [text, setText] = useState("");
  const [sessionToken, setSessionToken] = useState("");
  const [loadingSession, setLoadingSession] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);\n  const speechRecognitionRef = useRef<{ stop: () => void } | null>(null);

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
    };
  }, []);

  async function submit() {
    setError("");
    setResult("");
    if (!organizationId) {
      setError("Prima accedi e seleziona lo studio dall'Area personale.");
      return;
    }
    if (!sessionToken) {
      setError("Per usare questo strumento devi accedere al tuo account.");
      return;
    }
    const content = [contextPrefix?.trim(), text.trim()].filter(Boolean).join("\n\n");
    if (!content) {
      setError("Inserisci il testo da elaborare.");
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
          <p>Puoi incollare il testo estratto da un documento. Massimo 30.000 caratteri.</p>
        </div>
      </div>
      <div className="pro-privacy-notice" role="note">
        <b>Ambiente da configurare e verificare</b>
        <p>Il testo viene inviato solo al modello privato configurato dallo studio. Fino alla verifica dei contratti, delle misure privacy e della configurazione del servizio, usa esclusivamente contenuti fittizi e senza dati personali o sanitari reali.</p>
      </div>
      <label className="medora-ai-input-label" htmlFor="medora-ai-source">{voiceInput ? "Detta o incolla la relazione" : "Testo da elaborare"}</label>
      {voiceInput && <button type="button" className="agenda-edit-button" onClick={() => {
        type Recognition = { lang: string; continuous: boolean; interimResults: boolean; stop: () => void; onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start: () => void };
        type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
        const speechWindow = window as SpeechWindow;
        const Speech = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
        if (!Speech) { setError("La dettatura non è supportata da questo browser. Usa la dettatura della tastiera o incolla la trascrizione."); return; }
        if (listening) { speechRecognitionRef.current?.stop(); setListening(false); return; }
        const recognition = new Speech();
        recognition.lang = "it-IT";
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.onresult = (event) => {
          const spoken = Array.from(event.results).slice(event.resultIndex).map((result) => result[0]?.transcript ?? "").join(" ").trim();
          if (spoken) setText((current) => [current.trim(), spoken].filter(Boolean).join(" "));
        };
        recognition.onerror = () => { setListening(false); setError("Dettatura interrotta. Verifica i permessi del microfono."); };
        recognition.onend = () => setListening(false);
        try { recognition.start(); setListening(true); } catch { setError("Non è stato possibile avviare il microfono."); }
      }} disabled={busy}>{listening ? "Dettatura avviata…" : "🎙️ Detta"}</button>
      <textarea
        id="medora-ai-source"
        className="medora-ai-textarea"
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={30_000}
        rows={7}
        placeholder={voiceInput ? "Parla o incolla la trascrizione. Verifica nomi, date e termini prima di elaborare…" : "Incolla qui il testo da controllare o rielaborare…"}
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
          <pre>{result}</pre>
          <button type="button" className="back-link" onClick={() => navigator.clipboard.writeText(result).catch(() => setError("Non è stato possibile copiare il risultato."))}>Copia risultato</button>
        </div>
      )}
    </section>
  );
}
