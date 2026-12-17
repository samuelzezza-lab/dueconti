"use client";

import { useEffect, useState } from "react";
import "./patient-qr.css";

type Notice = { version: string; controllerName: string; contact: string; text: string };
type PatientMessage = { language: string; message: string; expiresAt: string; humanApproved: boolean };

export default function PatientQrPortal({ token }: { token: string | null }) {
  const [activeToken, setActiveToken] = useState<string | null>(token);
  const [tokenResolved, setTokenResolved] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [noticeError, setNoticeError] = useState("");
  const [recipientConfirmed, setRecipientConfirmed] = useState(false);
  const [privacyNoticeRead, setPrivacyNoticeRead] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<PatientMessage | null>(null);
  const [error, setError] = useState("");

  async function loadMessage() {
    const response = await fetch("/api/patient/qr/message", { cache: "no-store", credentials: "same-origin" });
    const payload = await response.json().catch(() => null) as PatientMessage | { error?: string } | null;
    if (!response.ok || !payload || !("message" in payload)) {
      throw new Error(payload && "error" in payload && payload.error ? payload.error : "Messaggio non disponibile o sessione scaduta.");
    }
    setMessage(payload);
  }

  useEffect(() => {
    const fragmentToken = window.location.hash.startsWith("#")
      ? window.location.hash.slice(1)
      : "";
    setActiveToken(token ?? (fragmentToken || null));
    setTokenResolved(true);
  }, [token]);

  useEffect(() => {
    let active = true;
    if (!tokenResolved) return () => { active = false; };
    if (!activeToken) {
      loadMessage().catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : "Sessione non disponibile.");
      });
      return () => { active = false; };
    }
    if (!/^[A-Za-z0-9_-]{43}$/.test(activeToken)) {
      setNoticeError("Il codice non è valido. Chiedi allo studio di crearne uno nuovo.");
      return () => { active = false; };
    }
    fetch("/api/patient/qr/notice", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: activeToken }),
      cache: "no-store",
    })
      .then(async (response) => {
        const payload = await response.json().catch(() => null) as Notice | { error?: string } | null;
        if (!response.ok || !payload || !("text" in payload)) throw new Error(payload && "error" in payload && payload.error ? payload.error : "Informativa non disponibile.");
        if (active) setNotice(payload);
      })
      .catch((caught) => {
        if (active) setNoticeError(caught instanceof Error ? caught.message : "Informativa non disponibile.");
      });
    return () => { active = false; };
  }, [activeToken, tokenResolved]);

  async function confirmAndOpen() {
    setError("");
    if (!activeToken || !notice || !recipientConfirmed || !privacyNoticeRead) {
      setError("Completa entrambe le conferme per continuare.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/patient/qr/claim", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          token: activeToken,
          recipientConfirmed,
          privacyNoticeRead,
          privacyNoticeVersion: notice.version,
        }),
      });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error ?? "Il codice non è più valido. Chiedi allo studio di crearne uno nuovo.");
      window.history.replaceState(null, "", "/patient/qr");
      await loadMessage();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Servizio temporaneamente non disponibile.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="patient-qr-page">
      <section className="patient-qr-card">
        <div className="patient-qr-brand"><span>+</span> Sanità360</div>
        {message ? (
          <div className="patient-qr-message">
            <div className="patient-qr-status">MESSAGGIO DELLO STUDIO</div>
            <h1>Il tuo messaggio</h1>
            <p className="patient-qr-language">Lingua: {message.language}</p>
            <article>{message.message}</article>
            <p className="patient-qr-expiry">L'accesso online a questo messaggio termina alle {new Date(message.expiresAt).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })} e può essere interrotto dallo studio. Puoi stampare o salvare una copia da conservare nel tempo: una copia salvata sul tuo dispositivo non può essere cancellata o revocata dallo studio.</p>
            <button type="button" className="patient-qr-primary" onClick={() => window.print()}>Stampa o salva una copia</button>
            <p className="patient-qr-footnote">Il testo è stato predisposto e approvato dallo studio. Per chiarimenti, contatta direttamente il personale sanitario. La copia che salvi resta sotto il tuo controllo.</p>
          </div>
        ) : activeToken ? (
          <>
            <div className="patient-qr-status">ACCESSO TEMPORANEO</div>
            <h1>Prima di aprire il messaggio</h1>
            {notice ? (
              <>
                <div className="patient-qr-notice">
                  <h2>Informativa dello studio</h2>
                  <p className="patient-qr-controller"><b>Titolare:</b> {notice.controllerName}</p>
                  <p>{notice.text}</p>
                  <p className="patient-qr-controller"><b>Contatto:</b> {notice.contact}</p>
                </div>
                <label className="patient-qr-check"><input type="checkbox" checked={recipientConfirmed} onChange={(event) => setRecipientConfirmed(event.target.checked)} /><span>Dichiaro di essere il destinatario previsto di questo messaggio.</span></label>
                <label className="patient-qr-check"><input type="checkbox" checked={privacyNoticeRead} onChange={(event) => setPrivacyNoticeRead(event.target.checked)} /><span>Confermo di aver letto l'informativa dello studio riportata sopra.</span></label>
                <p className="patient-qr-disclaimer">Queste dichiarazioni registrano la tua presa visione e non verificano la tua identità né costituiscono un consenso generale al trattamento dei dati.</p>
                <button type="button" className="patient-qr-primary" disabled={busy || !recipientConfirmed || !privacyNoticeRead} onClick={confirmAndOpen}>{busy ? "Verifica in corso…" : "Apri il messaggio"}</button>
              </>
            ) : <p className="patient-qr-error" role="alert">{noticeError || "Caricamento informativa…"}</p>}
          </>
        ) : (
          <>
            <h1>Sessione non disponibile</h1>
            <p>Il collegamento non è più valido. Se hai appena aperto il QR, chiedi allo studio di generarne uno nuovo.</p>
          </>
        )}
        {(error || noticeError && notice) && <p className="patient-qr-error" role="alert">{error || noticeError}</p>}
      </section>
      <footer className="patient-qr-footer">Accesso temporaneo e protetto · Non condividere questo collegamento</footer>
    </main>
  );
}
