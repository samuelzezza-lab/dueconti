"use client";

import { useEffect, useMemo, useState } from "react";
import { medoraSupabase } from "@/lib/medora-client";
import { buildPatientPdfPrintHtml } from "@/server/medora/patient-pdf";

type ApprovedVersion = { id: string; language: string; versionNumber: number; approvedAt: string };
type PatientDocument = { id: string; createdAt: string; versions: ApprovedVersion[] };
type Snapshot = { documents: PatientDocument[] };
type Language = { code: string; label: string };

const LANGUAGES: Language[] = [
  {code:"it",label:"Italiano"},{code:"en",label:"Inglese"},{code:"fr",label:"Francese"},
  {code:"es",label:"Spagnolo"},{code:"de",label:"Tedesco"},{code:"pt",label:"Portoghese"},
  {code:"ro",label:"Rumeno"},{code:"sq",label:"Albanese"},{code:"ar",label:"Arabo"},
  {code:"zh",label:"Cinese (semplificato)"},{code:"ru",label:"Russo"},{code:"uk",label:"Ucraino"},
  {code:"pl",label:"Polacco"},{code:"bn",label:"Bengalese"},{code:"hi",label:"Hindi"},
  {code:"ur",label:"Urdu"},{code:"pa",label:"Punjabi"},{code:"tr",label:"Turco"},
  {code:"nl",label:"Olandese"},{code:"el",label:"Greco"},{code:"sr",label:"Serbo"},
  {code:"hr",label:"Croato"},{code:"bg",label:"Bulgaro"},{code:"hu",label:"Ungherese"},
  {code:"cs",label:"Ceco"},{code:"sk",label:"Slovacco"},{code:"sv",label:"Svedese"},
  {code:"ja",label:"Giapponese"},{code:"tl",label:"Filippino"},{code:"fa",label:"Persiano"},
];

export default function MedoraPatientPdf({ organizationId }: { organizationId: string | null }) {
  const [token, setToken] = useState("");
  const [loadingSession, setLoadingSession] = useState(true);
  const [snapshot, setSnapshot] = useState<Snapshot>({ documents: [] });
  const [documentId, setDocumentId] = useState("");
  const [language, setLanguage] = useState("it");
  const [content, setContent] = useState("");
  const [approved, setApproved] = useState(false);
  const [selectedVersionId, setSelectedVersionId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const selectedDocument = useMemo(
    () => snapshot.documents.find((item) => item.id === documentId) ?? null,
    [snapshot.documents, documentId],
  );
  const selectedVersions = selectedDocument?.versions ?? [];

  useEffect(() => {
    let active = true;
    medoraSupabase.auth.getSession().then(({ data }) => {
      if (active) {
        setToken(data.session?.access_token ?? "");
        setLoadingSession(false);
      }
    }).catch(() => {
      if (active) {
        setError("Non riesco a verificare la sessione. Accedi di nuovo.");
        setLoadingSession(false);
      }
    });
    const { data: listener } = medoraSupabase.auth.onAuthStateChange((_event, session) => {
      setToken(session?.access_token ?? "");
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  async function loadApprovedVersions() {
    if (!organizationId || !token) return;
    const response = await fetch(`/api/medora/patient-pdf?organizationId=${encodeURIComponent(organizationId)}`, {
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const payload = await response.json().catch(() => null) as Snapshot | { error?: string } | null;
    if (!response.ok || !payload || !("documents" in payload) || !Array.isArray(payload.documents)) {
      throw new Error(payload && "error" in payload ? payload.error ?? "Impossibile caricare i documenti." : "Impossibile caricare i documenti.");
    }
    setSnapshot(payload);
    setDocumentId((current) => payload.documents.some((item) => item.id === current) ? current : payload.documents[0]?.id ?? "");
  }

  useEffect(() => {
    if (!organizationId || !token) return;
    let active = true;
    loadApprovedVersions().catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Impossibile caricare i documenti.");
    });
    return () => { active = false; };
  }, [organizationId, token]);

  async function saveApprovedVersion() {
    if (!organizationId || !token || !documentId || !content.trim() || !approved) {
      setError("Seleziona un documento, inserisci il testo finale e conferma di averlo revisionato.");
      return;
    }
    setLoading(true);
    setError("");
    setStatus("");
    try {
      const response = await fetch("/api/medora/patient-pdf", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify({ organizationId, documentId, language, content, humanApproved: true }),
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as { id?: string; error?: string } | null;
      if (!response.ok || !payload?.id) throw new Error(payload?.error ?? "Approvazione non riuscita.");
      setContent("");
      setApproved(false);
      setSelectedVersionId(payload.id);
      setStatus("Versione approvata e archiviata nell'area privata dello studio.");
      await loadApprovedVersions();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Approvazione non riuscita.");
    } finally {
      setLoading(false);
    }
  }

  async function printApprovedVersion(versionId: string) {
    if (!organizationId || !token) return;
    // Open synchronously from the user's click so the browser does not block the print window.
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setError("Il browser ha bloccato la finestra di stampa. Consenti i popup per Sanità360 e riprova.");
      return;
    }
    printWindow.document.write("<!doctype html><title>Preparazione documento…</title><p>Preparazione della copia approvata…</p>");
    printWindow.document.close();
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/medora/patient-pdf?organizationId=${encodeURIComponent(organizationId)}&versionId=${encodeURIComponent(versionId)}`, {
        headers: { authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as { text?: string; language?: string; versionNumber?: number; error?: string } | null;
      if (!response.ok || typeof payload?.text !== "string" || typeof payload.language !== "string") {
        throw new Error(payload?.error ?? "La versione approvata non è disponibile.");
      }
      const html = buildPatientPdfPrintHtml({
        text: payload.text,
        language: payload.language,
        versionNumber: payload.versionNumber ?? 1,
      });
      printWindow.document.open();
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      setStatus("Anteprima pronta. Nella finestra di stampa scegli «Salva come PDF» oppure stampa su carta.");
    } catch (reason) {
      printWindow.close();
      setError(reason instanceof Error ? reason.message : "Impossibile preparare il PDF.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="work-quote-builder" aria-label="Generazione PDF paziente">
      <div className="work-quote-heading">
        <div>
          <span className="work-eyebrow">COPIA PER IL PAZIENTE</span>
          <h2>Prepara e consegna un PDF</h2>
          <p>Inserisci la versione finale già controllata. Solo un professionista autorizzato con autenticazione a più fattori può approvarla ed esportarla.</p>
        </div>
      </div>

      {loadingSession ? <p>Verifica dell'accesso…</p> : !token ? <p>Accedi al tuo account Sanità360 per gestire le copie paziente.</p> : !organizationId ? <p>Seleziona prima uno studio sanitario attivo.</p> : (
        <>
          <label className="work-document-template">Documento originale
            <select value={documentId} onChange={(event) => { setDocumentId(event.target.value); setSelectedVersionId(""); }}>
              <option value="">Seleziona un documento verificato</option>
              {snapshot.documents.map((item) => <option key={item.id} value={item.id}>Documento del {new Intl.DateTimeFormat("it-IT", { dateStyle: "medium" }).format(new Date(item.createdAt))} · {item.versions.length} versioni approvate</option>)}
            </select>
          </label>
          <label className="work-document-template">Lingua della copia paziente
            <select value={language} onChange={(event) => setLanguage(event.target.value)}>
              {LANGUAGES.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
            </select>
          </label>
          <label className="work-document-template">Testo finale tradotto o semplificato
            <textarea rows={7} maxLength={20000} value={content} onChange={(event) => { setContent(event.target.value); setApproved(false); }} placeholder="Incolla qui il testo definitivo preparato con Sanità360 e già verificato dal professionista. Controlla in particolare numeri, date, dosaggi e indicazioni." />
          </label>
          <label className="work-form-check">
            <input type="checkbox" checked={approved} onChange={(event) => setApproved(event.target.checked)} />
            Confermo di aver letto e revisionato integralmente il testo e di approvare questa versione per la consegna al paziente.
          </label>
          <button type="button" className="work-quote-submit" disabled={loading || !documentId || !content.trim() || !approved} onClick={() => void saveApprovedVersion()}>
            {loading ? "Attendi…" : "Approva e archivia la versione"}
          </button>

          <div className="work-document-approved-list">
            <h3>Versioni approvate disponibili</h3>
            {!selectedVersions.length ? <p>Nessuna versione approvata per questo documento.</p> : selectedVersions.map((version) => (
              <div key={version.id} className="work-document-approved-row">
                <span><b>{LANGUAGES.find((item) => item.code === version.language)?.label ?? version.language}</b><small>Versione {version.versionNumber} · {new Intl.DateTimeFormat("it-IT", { dateStyle: "medium", timeStyle: "short" }).format(new Date(version.approvedAt))}</small></span>
                <button type="button" disabled={loading} onClick={() => void printApprovedVersion(version.id)}>Stampa / Salva come PDF</button>
              </div>
            ))}
          </div>
          <p className="work-quote-warning">La copia viene scaricata o stampata dal professionista, non inviata automaticamente. Per dati sanitari, consegnala direttamente al paziente secondo la procedura dello studio o usa un portale già autenticato e approvato dal titolare. Non inviare allegati sanitari con email ordinaria non protetta.</p>
        </>
      )}
      {status && <p role="status" className="work-quote-success">{status}</p>}
      {error && <p role="alert" className="work-quote-error">{error}</p>}
    </section>
  );
}
