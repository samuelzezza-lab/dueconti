"use client";

import { useEffect, useState } from "react";

const languages = [
  ["it", "Italiano"], ["en", "English"], ["fr", "Français"], ["es", "Español"],
  ["de", "Deutsch"], ["pt", "Português"], ["ro", "Română"], ["sq", "Shqip"],
  ["ar", "العربية"], ["zh", "中文"], ["ru", "Русский"], ["uk", "Українська"],
  ["pl", "Polski"], ["bn", "বাংলা"], ["hi", "हिन्दी"], ["ur", "اردو"],
  ["pa", "ਪੰਜਾਬੀ"], ["tr", "Türkçe"], ["nl", "Nederlands"], ["el", "Ελληνικά"],
  ["sr", "Српски"], ["hr", "Hrvatski"], ["bg", "Български"], ["hu", "Magyar"],
  ["cs", "Čeština"], ["sk", "Slovenčina"], ["sv", "Svenska"], ["ja", "日本語"],
  ["tl", "Filipino"], ["fa", "فارسی"],
] as const;

type PatientMessage = { language: string; message: string; expiresAt: string; humanApproved: true };

export default function PatientPage() {
  const [token, setToken] = useState("");
  const [language, setLanguage] = useState("it");
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<PatientMessage | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setToken(window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "");
  }, []);

  async function openMessage() {
    if (!token || !accepted || loading) return;
    setLoading(true);
    setError("");
    try {
      const claim = await fetch("/api/patient/qr/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, language }),
        cache: "no-store",
      });
      const claimData = await claim.json();
      if (!claim.ok) throw new Error(claimData.error || "Questo codice non è più valido.");
      window.history.replaceState(null, "", window.location.pathname);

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
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-700 text-2xl font-bold text-white">S</div>
          <p className="text-sm font-semibold tracking-wide text-blue-700">SANITÀ360</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Messaggio dello studio</h1>
          <p className="mt-3 text-lg leading-7 text-slate-600">Scegli la lingua per leggere il messaggio preparato dal tuo studio sanitario.</p>
        </header>

        {message ? (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8" aria-live="polite">
            <div className="mb-5 inline-flex rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-800">Messaggio dello studio</div>
            <p className="whitespace-pre-wrap break-words text-lg leading-8">{message.message}</p>
            <p className="mt-8 border-t border-slate-100 pt-4 text-sm text-slate-500">Questo messaggio è stato preparato e approvato dallo studio. Per chiarimenti, rivolgiti direttamente al personale sanitario.</p>
          </section>
        ) : (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <label htmlFor="patient-language" className="block text-lg font-semibold">In quale lingua vuoi leggere?</label>
            <select id="patient-language" value={language} onChange={(event) => setLanguage(event.target.value)} className="mt-3 min-h-14 w-full rounded-xl border border-slate-300 bg-white px-4 text-lg outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100">
              {languages.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
            </select>

            <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl bg-slate-50 p-4 text-base leading-6">
              <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-blue-700" />
              <span>Ho capito che leggerò il messaggio preparato e approvato dallo studio sanitario.</span>
            </label>

            {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-base text-red-800">{error}</p>}
            {!token && !error && <p className="mt-4 rounded-xl bg-amber-50 p-4 text-base text-amber-900">Apri il codice QR ricevuto dallo studio per continuare.</p>}

            <button type="button" onClick={openMessage} disabled={!token || !accepted || loading} className="mt-6 min-h-14 w-full rounded-xl bg-blue-700 px-5 py-3 text-lg font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300">
              {loading ? "Apertura in corso…" : "Apri il messaggio"}
            </button>
            <p className="mt-5 text-center text-sm leading-6 text-slate-500">Il codice è utilizzabile una sola volta e la lettura termina automaticamente entro 30 minuti. Lo studio può interromperla in qualsiasi momento.</p>
          </section>
        )}
        <footer className="mt-8 text-center text-sm text-slate-500">Sanità360 · Accesso temporaneo e protetto</footer>
      </div>
    </main>
  );
}
