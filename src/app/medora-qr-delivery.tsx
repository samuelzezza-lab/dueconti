"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { medoraSupabase } from "@/lib/medora-client";

type ApprovedVersion = { id: string; language: string; versionNumber: number; approvedAt: string };
type EligibleDocument = { id: string; versions: ApprovedVersion[] };
type Share = { id: string; document_id: string; expires_at: string; consumed_at: string | null; revoked_at: string | null; patient_session_revoked_at: string | null; created_at: string };
type Snapshot = { releaseEnabled: boolean; documents: EligibleDocument[]; shares: Share[] };

export default function MedoraQrDelivery({ organizationId, refreshKey = 0 }: { organizationId: string | null; refreshKey?: number }) {
  const [sessionToken, setSessionToken] = useState("");
  const [loadingSession, setLoadingSession] = useState(true);
  const [loading, setLoading] = useState(false);
  const [snapshot, setSnapshot] = useState<Snapshot>({ releaseEnabled: false, documents: [], shares: [] });
  const [documentId, setDocumentId] = useState("");
  const [language, setLanguage] = useState("");
  const [shareId, setShareId] = useState("");
  const [qrConsumed, setQrConsumed] = useState(false);
  const [qrImage, setQrImage] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    medoraSupabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSessionToken(data.session?.access_token ?? "");
        setLoadingSession(false);
      }
    }).catch(() => {
      if (active) {
        setError("Non riesco a verificare la sessione. Accedi di nuovo.");
        setLoadingSession(false);
      }
    });
    const { data: listener } = medoraSupabase.auth.onAuthStateChange((_event, session) => {
      setSessionToken(session?.access_token ?? "");
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  async function loadSnapshot() {
    if (!organizationId || !sessionToken) return;
    const response = await fetch(`/api/medora/qr-shares?organizationId=${encodeURIComponent(organizationId)}`, {
      headers: { authorization: `Bearer ${sessionToken}` },
      cache: "no-store",
    });
    const payload = await response.json().catch(() => null) as Snapshot | { error?: string } | null;
    if (!response.ok || !payload || !("documents" in payload)) {
      throw new Error(payload && "error" in payload && payload.error ? payload.error : "Non è stato possibile caricare i documenti approvati.");
    }
    setSnapshot(payload);
    const selected = payload.documents.find((item) => item.id === documentId) ?? payload.documents[0];
    if (selected) {
      if (!documentId) setDocumentId(selected.id);
      if (!language || !selected.versions.some((version) => version.language === language)) {
        setLanguage(selected.versions[0]?.language ?? "");
      }
    }
  }

  useEffect(() => {
    if (!organizationId || !sessionToken) return;
    let active = true;
    setLoading(true);
    loadSnapshot().catch((caught) => {
      if (active) setError(caught instanceof Error ? caught.message : "Servizio temporaneamente non disponibile.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [organizationId, sessionToken, refreshKey]);

  const selectedDocument = useMemo(
    () => snapshot.documents.find((document) => document.id === documentId) ?? null,
    [snapshot.documents, documentId],
  );
  const availableLanguages = selectedDocument?.versions ?? [];

  useEffect(() => {
    if (!shareId || qrConsumed || !organizationId || !sessionToken) return;
    const timer = window.setInterval(async () => {
      try {
        const response = await fetch(`/api/medora/qr-shares?organizationId=${encodeURIComponent(organizationId)}`, {
          headers: { authorization: `Bearer ${sessionToken}` },
          cache: "no-store",
        });
        const payload = await response.json() as Snapshot;
        if (!response.ok || !Array.isArray(payload.shares)) return;
        const current = payload.shares.find((item) => item.id === shareId);
        if (!current) return;
        if (current.consumed_at) {
          setQrImage("");
          setQrConsumed(true);
          setStatus("QR utilizzato. La sessione paziente è stata attivata; puoi interromperla subito da qui.");
          setSnapshot(payload);
        } else if (current.revoked_at || Date.parse(current.expires_at) <= Date.now()) {
          setQrImage("");
          setStatus(current.revoked_at ? "Codice revocato." : "Codice scaduto.");
          setShareId("");
          setQrConsumed(false);
          setSnapshot(payload);
        }
      } catch {
        // Keep the current QR visible; the server remains the authority on validity.
      }
    }, 4000);
    return () => window.clearInterval(timer);
  }, [shareId, qrConsumed, organizationId, sessionToken]);

  async function createShare() {
    setError("");
    setStatus("");
    if (!snapshot.releaseEnabled) {
      setError("La consegna QR al paziente è disabilitata fino al completamento delle verifiche indipendenti del destinatario e delle approvazioni privacy e sicurezza.");
      return;
    }
    if (!organizationId || !sessionToken || !documentId || !language) {
      setError("Accedi allo studio e seleziona un documento con una versione approvata.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/medora/qr-shares", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${sessionToken}` },
        cache: "no-store",
        body: JSON.stringify({ organizationId, documentId, language }),
      });
      const payload = await response.json().catch(() => null) as { token?: string; shareId?: string; expiresAt?: string; error?: string } | null;
      if (!response.ok || !payload?.token || !payload.shareId || !payload.expiresAt) {
        throw new Error(payload?.error ?? "Non è stato possibile creare il codice.");
      }
      const patientUrl = `${window.location.origin}/patient/qr#${payload.token}`;
      const image = await QRCode.toDataURL(patientUrl, { width: 360, margin: 2, errorCorrectionLevel: "H" });
      setQrImage(image);
      setShareId(payload.shareId);
      setQrConsumed(false);
      setExpiresAt(payload.expiresAt);
      setStatus("Codice monouso pronto. Mostralo al paziente e attendi la conferma di apertura.");
      await loadSnapshot();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Servizio temporaneamente non disponibile.");
    } finally {
      setLoading(false);
    }
  }

  async function revokeShare() {
    if (!organizationId || !sessionToken || !shareId) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/medora/qr-shares/revoke", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${sessionToken}` },
        cache: "no-store",
        body: JSON.stringify({ organizationId, shareId }),
      });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error ?? "Non è stato possibile revocare il codice.");
      setQrImage("");
      setShareId("");
      setQrConsumed(false);
      setStatus("Codice o sessione paziente revocati dallo studio.");
      await loadSnapshot();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Servizio temporaneamente non disponibile.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="medora-qr-workspace" aria-labelledby="medora-qr-workspace-title">
      <div className="medora-qr-workspace-heading">
        <span className="eyebrow-small">PORTALE PAZIENTE</span>
        <h3 id="medora-qr-workspace-title">Condivisioni QR paziente</h3>
        <p>La consegna al paziente sarà disponibile solo dopo il completamento delle verifiche di identità, privacy e sicurezza.</p>
      </div>
      {!organizationId ? (
        <p className="medora-ai-hint">Accedi e seleziona uno studio dall'Area personale.</p>
      ) : loadingSession ? (
        <p className="medora-ai-hint">Verifica accesso…</p>
      ) : !sessionToken ? (
        <p className="medora-ai-hint">Accedi con il tuo account per gestire le condivisioni.</p>
      ) : (
        <>
          {snapshot.releaseEnabled && (
          <>
          <div className="medora-qr-select-grid">
            <label>Documento approvato
              <select value={documentId} onChange={(event) => {
                const next = snapshot.documents.find((item) => item.id === event.target.value);
                setDocumentId(event.target.value);
                setLanguage(next?.versions[0]?.language ?? "");
              }} disabled={loading || snapshot.documents.length === 0}>
                <option value="">Seleziona un documento</option>
                {snapshot.documents.map((item) => <option key={item.id} value={item.id}>Documento · {item.id.slice(0, 8)}</option>)}
              </select>
            </label>
            <label>Lingua approvata
              <select value={language} onChange={(event) => setLanguage(event.target.value)} disabled={!availableLanguages.length || loading}>
                <option value="">Seleziona una lingua</option>
                {availableLanguages.map((version) => <option key={version.id} value={version.language}>{version.language.toUpperCase()} · versione {version.versionNumber}</option>)}
              </select>
            </label>
          </div>
          {loading && <p className="medora-ai-hint">Caricamento e verifica…</p>}
          {!loading && snapshot.documents.length === 0 && <p className="medora-qr-empty">Non ci sono ancora documenti idonei. Prima occorrono caricamento sicuro, scansione completata e approvazione della versione da condividere.</p>}
          </>
          )}
          {snapshot.releaseEnabled ? (
            <button type="button" className="account-live-primary" onClick={createShare} disabled={loading || !documentId || !language || Boolean(qrImage)}>
              Crea QR monouso
            </button>
          ) : (
            <div className="medora-qr-empty" role="status">
              <b>Funzione non ancora attivata</b>
              <p>Non creare né consegnare codici QR per dati sanitari. La funzione resta bloccata finché non saranno verificati il destinatario, l'informativa dello studio e tutti i controlli privacy e sicurezza.</p>
            </div>
          )}
          {qrImage && (
            <div className="medora-qr-active">
              <img src={qrImage} alt="Codice QR temporaneo per il paziente" />
              <div><b>Mostra il codice al paziente</b><p>Scade il {new Date(expiresAt).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}. Il codice si disattiva al primo utilizzo valido.</p></div>
              <button type="button" className="medora-qr-revoke" onClick={revokeShare} disabled={loading}>Revoca accesso</button>
            </div>
          )}
          {qrConsumed && shareId && (
            <div className="medora-qr-consumed">
              <b>QR utilizzato · sessione attiva</b>
              <p>Il paziente ha attivato l'accesso. Il messaggio potrebbe non essere ancora stato caricato; puoi interrompere subito la sessione.</p>
              <button type="button" className="medora-qr-revoke" onClick={revokeShare} disabled={loading}>Interrompi subito la sessione</button>
            </div>
          )}
          {status && <p className="medora-qr-status" role="status">{status}</p>}
          {error && <p className="pro-error" role="alert">{error}</p>}
          <button type="button" className="back-link" onClick={() => loadSnapshot().catch((caught) => setError(caught instanceof Error ? caught.message : "Aggiornamento non riuscito."))} disabled={loading}>Aggiorna elenco e stato</button>
        </>
      )}
    </section>
  );
}
