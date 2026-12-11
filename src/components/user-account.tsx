"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AuthPanel from "@/components/auth-panel";
import {
  readSamuelSession,
  refreshSamuelSession,
  signOutSamuel,
  updateSamuelPassword,
  updateSamuelProfile,
  type SamuelSession,
} from "@/lib/samuel-auth";

export default function UserAccount() {
  const [session, setSession] = useState<SamuelSession | null>(null);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const actionLock = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [offline, setOffline] = useState(false);

  const acceptSession = useCallback((value: SamuelSession) => {
    setSession(value);
    setName(String(value.user.user_metadata?.full_name || value.user.user_metadata?.name || ""));
  }, []);

  useEffect(() => {
    const syncSession = () => {
      const current = readSamuelSession();
      if (current) acceptSession(current);
      else { setSession(null); setName(""); }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === "fuorisede-auth-v1") syncSession();
    };
    window.addEventListener("samuel:session-changed", syncSession);
    window.addEventListener("storage", onStorage);
    return () => { window.removeEventListener("samuel:session-changed", syncSession); window.removeEventListener("storage", onStorage); };
  }, [acceptSession]);

  useEffect(() => {
    let active = true;
    const syncNetwork = () => setOffline(!navigator.onLine);
    syncNetwork();
    window.addEventListener("online", syncNetwork);
    window.addEventListener("offline", syncNetwork);
    const load = async () => {
      const current = readSamuelSession();
      if (current) {
        try {
          const refreshed = await refreshSamuelSession(current);
          if (active) acceptSession(refreshed);
        } catch {
          if (active) setSession(null);
        }
      }
      if (active) {
        setRecoveryMode(new URLSearchParams(window.location.search).get("mode") === "recovery");
        setReady(true);
      }
    };
    void load();
    return () => { active = false; window.removeEventListener("online", syncNetwork); window.removeEventListener("offline", syncNetwork); };
  }, [acceptSession]);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!session || actionLock.current) return;
    actionLock.current = true;
    setBusy(true); setError(""); setNotice("");
    try {
      const updated = await updateSamuelProfile(session, name);
      acceptSession(updated);
      setNotice("Profilo aggiornato.");
    } catch (e) { setError(e instanceof Error ? e.message : "Non riesco ad aggiornare il profilo."); }
    finally { actionLock.current = false; setBusy(false); }
  };

  const deleteAccount = async () => {
    if (!session || deleting || busy || actionLock.current) return;
    const confirmed = window.confirm("Vuoi eliminare definitivamente il tuo account e i dati personali? I dati creati da te nelle case condivise saranno eliminati; se sei proprietario, la gestione passerà a un altro membro. L'operazione non può essere annullata.");
    if (!confirmed) return;
    actionLock.current = true;
    setDeleting(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ confirmation: "ELIMINA" }),
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Eliminazione non riuscita. Riprova.");
      await signOutSamuel(null);
      localStorage.removeItem("samuel-home-access-v1");
      setSession(null); setName("");
      window.location.assign("/?accountDeleted=1");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Non riesco a eliminare l'account. Riprova.");
    } finally { actionLock.current = false; setDeleting(false); }
  };

  const savePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!session || actionLock.current) return;
    if (newPassword.length < 10) { setError("La password deve contenere almeno 10 caratteri."); return; }
    actionLock.current = true;
    setBusy(true); setError(""); setNotice("");
    try {
      await updateSamuelPassword(session, newPassword);
      setSession(null);
      setNewPassword("");
      setRecoveryMode(false);
      window.history.replaceState({}, "", "/area-utente");
      setNotice("Password aggiornata. Per sicurezza abbiamo chiuso le sessioni attive: accedi di nuovo con la nuova password.");
    } catch (e) { setError(e instanceof Error ? e.message : "Non riesco ad aggiornare la password."); }
    finally { actionLock.current = false; setBusy(false); }
  };

  if (!ready) return <main className="samuel-account-page"><header className="samuel-account-topbar"><a href="/">samuel<span>.</span></a><a href="/">Torna a Samuel</a></header><div className="samuel-account-loading">Prepariamo il tuo spazio personale…</div></main>;
  if (!session) return <main className="samuel-account-page"><header className="samuel-account-topbar"><a href="/">samuel<span>.</span></a><a href="/">Torna a Samuel</a></header>{offline && <div className="samuel-account-offline" role="status"><b>Connessione assente</b><span>Per accedere al tuo account serve una connessione internet. Riprova quando torni online.</span></div>}{notice && <p className="samuel-auth-notice" role="status">{notice}</p>}{error && <p className="samuel-auth-error" role="alert">{error}</p>}<div className="samuel-account-auth-layout"><div className="samuel-account-intro"><span>IL TUO SPAZIO PERSONALE</span><h1>La tua vita,<br/><em>più semplice.</em></h1><p>Un unico accesso per le tue aree personali. Le tue attività, sempre organizzate.</p></div><AuthPanel onAuthenticated={acceptSession}/></div><div className="samuel-account-trust"><span>01 · UN SOLO ACCOUNT</span><span>02 · DATI PERSONALI PROTETTI</span><span>03 · ACCESSO SU OGNI DISPOSITIVO</span></div></main>;

  return <main className="samuel-account-page">
    <header className="samuel-account-topbar"><a href="/">samuel<span>.</span></a><a href="/">Torna a Samuel</a></header>
    <div className="samuel-account-dashboard">
    <div className="samuel-account-intro"><span>IL TUO SPAZIO PERSONALE</span><h1>La tua area<br/><em>utente.</em></h1><p>Gestisci il profilo e la sicurezza del tuo account Samuel.</p></div>
    <section className="samuel-account-card">
      <div className="samuel-account-identity"><div className="samuel-account-avatar">{(name || session.user.email || "S").slice(0,1).toUpperCase()}</div><div><b>{name || "Il tuo account"}</b><span>{session.user.email}</span></div></div>
      <form className="samuel-auth-form" onSubmit={saveProfile}><label>Nome visualizzato<input value={name} onChange={e => setName(e.target.value)} minLength={2} maxLength={60} required placeholder="Il tuo nome"/></label><button className="samuel-auth-submit" disabled={busy}>Salva profilo</button></form>
      <div className="samuel-account-links"><a href="/app?section=Finanze">Le mie finanze <span>↗</span></a><a href="/app?section=Coinquilini">Coinquilini <span>↗</span></a></div>
    </section>
    <section className="samuel-account-card"><div className="samuel-auth-kicker">SICUREZZA</div><h2>{recoveryMode ? "Scegli una nuova password" : "Cambia password"}</h2><form className="samuel-auth-form" onSubmit={savePassword}><label>Nuova password<input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} minLength={10} required autoComplete="new-password" placeholder="Almeno 10 caratteri"/></label><button className="samuel-auth-submit" disabled={busy}>Aggiorna password</button></form></section>
    {error && <p className="samuel-auth-error" role="alert">{error}</p>}
    {notice && <p className="samuel-auth-notice" role="status">{notice}</p>}
    <button className="samuel-account-signout" disabled={busy || deleting} onClick={async () => { if (actionLock.current) return; actionLock.current = true; setBusy(true); try { await signOutSamuel(session); setSession(null); setName(""); } finally { actionLock.current = false; setBusy(false); } }}>Esci dal tuo account</button>
    <section className="samuel-account-card" style={{ border: "1px solid #b91c1c" }}>
      <div className="samuel-auth-kicker">PRIVACY E DATI PERSONALI</div>
      <h2>Elimina il tuo account</h2>
      <p>L'eliminazione è definitiva. I dati personali e i contenuti da te creati saranno rimossi; le case condivise con altri membri saranno trasferite a un membro esistente quando possibile.</p>
      <button type="button" className="samuel-account-signout" disabled={busy || deleting} onClick={() => { void deleteAccount(); }}>{deleting ? "Eliminazione in corso…" : "Elimina definitivamente il mio account"}</button>
    </section>
    </div>
  </main>;
}
