"use client";

import { useEffect, useState } from "react";

type PatientMessage = { language: string; message: string; expiresAt: string; humanApproved: true };
const languageNames: Record<string, string> = {
  it:"Italiano", en:"Inglese", fr:"Francese", es:"Spagnolo", de:"Tedesco", pt:"Portoghese",
  ro:"Rumeno", sq:"Albanese", ar:"Arabo", zh:"Cinese", ru:"Russo", uk:"Ucraino", pl:"Polacco",
  bn:"Bengalese", hi:"Hindi", ur:"Urdu", pa:"Punjabi", tr:"Turco", nl:"Olandese", el:"Greco",
  sr:"Serbo", hr:"Croato", bg:"Bulgaro", hu:"Ungherese", cs:"Ceco", sk:"Slovacco",
  sv:"Svedese", ja:"Giapponese", tl:"Filippino", fa:"Persiano",
};

export default function PatientPage() {
  const [token, setToken] = useState("");
  const [recipientConfirmed, setRecipientConfirmed] = useState(false);
  const [noticeRead, setNoticeRead] = useState(false);
  const [loading, setLoading] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [message, setMessage] = useState<PatientMessage | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const qrToken = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "";
    setToken(qrToken);

    // Restore a previously claimed session after an accidental refresh.
    // The HttpOnly cookie is the only credential used for this recovery read.
    if (!qrToken) {
      fetch("/api/patient/qr/message", { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) return;
          const data = await response.json() as PatientMessage;
          if (!cancelled) {
            setMessage(data);
            setClaimed(true);
          }
        })
        .catch(() => undefined);
    }

    return () => { cancelled = true; };
  }, []);

  async function openMessage() {
    if (!token || !recipientConfirmed || !noticeRead || loading) return;
    setLoading(true);
    setError("");
    try {
      if (!claimed) {
        const claim = await fetch("/api/patient/qr/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token,
            recipientConfirmed: true,
            privacyNoticeRead: true,
            privacyNoticeVersion: "sanita360-patient-notice-v1",
          }),
          cache: "no-store",
        });
        const claimData = await claim.json();
        if (!claim.ok) throw new Error(claimData.error || "Questo codice non è più valido.");
        setClaimed(true);
        window.history.replaceState(null, "", window.location.pathname);
      }

      // If the one-time claim succeeds but loading the message fails temporarily,
      // the patient can retry the read without attempting to consume the QR again.
      const response = await fetch("/api/patient/qr/message", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Messaggio non disponibile.");
      setMessage(data as PatientMessage);
      setToken("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Si è verificato un problema. Chiedi aiuto allo studio.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:py-14">
      <div className="mx-auto w-full max-w-xl">
        <header className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-700 text-3xl font-bold text-white">+</div>
          <p className="text-sm font-semibold tracking-wide text-blue-700">SANITÀ360</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Messaggio dello studio</h1>
          <p className="mt-3 text-lg leading-7 text-slate-600">Il tuo studio sanitario ha preparato un messaggio per te.</p>
        </header>

        {message ? (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8" aria-live="polite">
            <div className="mb-5 inline-flex rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-800">Messaggio approvato dallo studio</div>
            <p className="mb-4 text-sm font-semibold text-slate-600">Lingua scelta dal medico: {languageNames[message.language] || message.language}</p>
            <p className="whitespace-pre-wrap break-words text-lg leading-8">{message.message}</p>
            <p className="mt-8 border-t border-slate-100 pt-4 text-sm leading-6 text-slate-500">Per dubbi o chiarimenti, rivolgiti direttamente al personale sanitario. Non modificare terapie o comportamenti sulla base di un messaggio non compreso.</p>
          </section>
        ) : (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="rounded-2xl bg-blue-50 p-4">
              <p className="font-semibold text-blue-950">La lingua è stata scelta dal medico</p>
              <p className="mt-1 text-sm leading-6 text-blue-900">Il messaggio si aprirà nella lingua predisposta e approvata dallo studio. Non devi selezionare una lingua.</p>
            </div>

            <div className="mt-6">
              <h2 className="text-lg font-bold">Prima di continuare</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">Leggi le informazioni e conferma le due dichiarazioni richieste per aprire il messaggio.</p>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 p-4">
              <h3 className="font-semibold">Informativa sul trattamento dei dati</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">L'informativa completa deve essere fornita dallo studio o dall'ente sanitario e indicare il titolare del trattamento, i contatti del DPO se nominato, le finalità, la base giuridica, i tempi di conservazione, i destinatari e i diritti del paziente.</p>
              <p className="mt-3 text-sm font-semibold text-amber-800">L’informativa specifica dello studio deve essere consegnata o resa disponibile dall’ente prima di usare questo QR. La privacy generale di Sanità360 non la sostituisce.</p>
              <label className="mt-4 flex cursor-pointer items-start gap-3 text-base leading-6">
                <input type="checkbox" checked={noticeRead} onChange={(event) => setNoticeRead(event.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-blue-700" />
                <span>Confermo di aver ricevuto e letto l'informativa sul trattamento dei dati relativa a questo servizio.</span>
              </label>
            </div>

            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 text-base leading-6">
              <input type="checkbox" checked={recipientConfirmed} onChange={(event) => setRecipientConfirmed(event.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-blue-700" />
              <span>Confermo di essere il destinatario del messaggio consegnato dallo studio.</span>
            </label>

            <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-950">
              <b>Consensi specifici</b>
              <p className="mt-1">La lettura di questo messaggio non costituisce un consenso generico a tutti i trattamenti sanitari. Se per una specifica attività è necessario un consenso, lo studio deve presentarlo separatamente, spiegandone finalità e conseguenze.</p>
            </div>

            {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-base text-red-800">{error}</p>}
            {!token && !error && <p className="mt-4 rounded-xl bg-amber-50 p-4 text-base text-amber-900">Apri il codice QR ricevuto dallo studio per continuare.</p>}

            <button type="button" onClick={openMessage} disabled={(!token && !claimed) || (!claimed && (!recipientConfirmed || !noticeRead)) || loading} className="mt-6 min-h-14 w-full rounded-xl bg-blue-700 px-5 py-3 text-lg font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300">
              {loading ? "Apertura in corso…" : claimed ? "Riprova ad aprire il messaggio" : "Conferma e apri il messaggio"}
            </button>
            <p className="mt-5 text-center text-sm leading-6 text-slate-500">Codice monouso · Accesso massimo 30 minuti · Lo studio può interrompere l'accesso in qualsiasi momento.</p>
          </section>
        )}
        <footer className="mt-8 text-center text-sm text-slate-500">Sanità360 · Accesso temporaneo e protetto</footer>
      </div>
    </main>
  );
}
