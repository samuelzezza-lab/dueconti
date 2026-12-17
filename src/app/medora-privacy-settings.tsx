"use client";

import { useEffect, useState } from "react";
import { medoraSupabase } from "@/lib/medora-client";

type Notice = {
  version: string;
  controllerName: string;
  contact: string;
  text: string;
  updatedAt?: string;
};

export default function MedoraPrivacySettings({
  organizationId,
  canEdit,
}: {
  organizationId: string | null;
  canEdit: boolean;
}) {
  const [sessionToken, setSessionToken] = useState("");
  const [controllerName, setControllerName] = useState("");
  const [contact, setContact] = useState("");
  const [noticeText, setNoticeText] = useState("");
  const [noticeVersion, setNoticeVersion] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    let active = true;
    setError("");
    setStatus("");
    setControllerName("");
    setContact("");
    setNoticeText("");
    setNoticeVersion("");
    setUpdatedAt("");

    async function load() {
      if (!organizationId) return;
      setLoading(true);
      try {
        const { data, error: sessionError } = await medoraSupabase.auth.getSession();
        const token = data.session?.access_token ?? "";
        if (sessionError || !token) throw new Error("Accedi nuovamente per gestire l'informativa.");
        if (!active) return;
        setSessionToken(token);
        const response = await fetch(
          "/api/medora/privacy-notice?organizationId=" + encodeURIComponent(organizationId),
          { headers: { authorization: "Bearer " + token }, cache: "no-store" },
        );
        const payload = await response.json().catch(() => null) as { notice?: Notice | null; error?: string } | null;
        if (!response.ok) throw new Error(payload?.error ?? "Non è stato possibile leggere l'informativa.");
        if (!active) return;
        if (payload?.notice) {
          setControllerName(payload.notice.controllerName);
          setContact(payload.notice.contact);
          setNoticeText(payload.notice.text);
          setNoticeVersion(payload.notice.version);
          setUpdatedAt(payload.notice.updatedAt ?? "");
        } else {
          setStatus(canEdit
            ? "Informativa non ancora configurata. Il QR paziente resta disabilitato fino al salvataggio."
            : "Il titolare dello studio non ha ancora configurato l'informativa paziente.");
        }
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : "Servizio temporaneamente non disponibile.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [organizationId, canEdit]);

  async function save() {
    if (!organizationId || !sessionToken || !canEdit || saving) return;
    setSaving(true);
    setError("");
    setStatus("");
    try {
      const response = await fetch(
        "/api/medora/privacy-notice?organizationId=" + encodeURIComponent(organizationId),
        {
          method: "PUT",
          headers: {
            authorization: "Bearer " + sessionToken,
            "content-type": "application/json",
          },
          body: JSON.stringify({ organizationId, controllerName, contact, text: noticeText }),
          cache: "no-store",
        },
      );
      const payload = await response.json().catch(() => null) as { notice?: Notice; error?: string } | null;
      if (!response.ok || !payload?.notice) {
        if (response.status === 403) throw new Error("Solo il proprietario o l'amministratore può modificare l'informativa.");
        throw new Error(payload?.error ?? "Non è stato possibile salvare l'informativa.");
      }
      setNoticeVersion(payload.notice.version);
      setUpdatedAt(payload.notice.updatedAt ?? "");
      setStatus("Informativa salvata. I QR non ancora utilizzati mostreranno questa versione aggiornata; le sessioni già aperte restano soggette alla propria scadenza o revoca.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Salvataggio non riuscito.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="account-live-card account-live-secondary" aria-labelledby="sanita360-privacy-title">
      <h2 id="sanita360-privacy-title">Informativa del titolare per il QR paziente</h2>
      <p>Ogni studio configura la propria informativa. Il QR non si attiva finché questa informativa non è salvata. La presa visione non è un consenso generale al trattamento dei dati.</p>
      {!canEdit && <p className="account-live-hint">Modalità sola lettura: chiedi al proprietario o all'amministratore di modificare i dati.</p>}
      {loading ? <p>Caricamento informativa…</p> : (
        <div className="account-live-form">
          <label>Nome del titolare del trattamento
            <input value={controllerName} onChange={(event) => setControllerName(event.target.value)} maxLength={200} disabled={!canEdit || saving} placeholder="Denominazione dello studio o del professionista" />
          </label>
          <label>Contatto privacy
            <input value={contact} onChange={(event) => setContact(event.target.value)} maxLength={300} disabled={!canEdit || saving} placeholder="Email o recapito indicato nell'informativa" />
          </label>
          <label>Testo dell'informativa approvata
            <textarea value={noticeText} onChange={(event) => setNoticeText(event.target.value)} minLength={100} maxLength={12_000} rows={8} disabled={!canEdit || saving} placeholder="Inserisci il testo dell'informativa validato dal titolare e dal referente privacy/DPO." />
          </label>
          <p className="account-live-hint">{noticeText.length.toLocaleString("it-IT")} / 12.000 caratteri{noticeVersion ? " · Versione " + noticeVersion.slice(0, 12) : ""}{updatedAt ? " · Aggiornata " + new Date(updatedAt).toLocaleString("it-IT") : ""}</p>
          {canEdit && <button className="account-live-primary" type="button" onClick={save} disabled={saving || loading || !organizationId || controllerName.trim().length < 2 || contact.trim().length < 5 || noticeText.trim().length < 100}>
            {saving ? "Salvataggio…" : "Salva informativa dello studio"}
          </button>}
        </div>
      )}
      {status && <p className="account-live-success" role="status">{status}</p>}
      {error && <p className="account-live-error" role="alert">{error}</p>}
    </section>
  );
}
