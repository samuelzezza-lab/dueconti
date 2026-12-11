"use client";

import { useCallback, useEffect, useState } from "react";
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
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [offline, setOffline] = useState(false);

  const acceptSession = useCallback((value: SamuelSession) => {
    setSession(value);
    setName(String(value.user.user_metadata?.full_name || value.user.user_metadata?.name || ""));
  }, []);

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
    if (!session) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const updated = await updateSamuelProfile(session, name);
      acceptSession(updated);
      setNotice("Profilo aggiornato.");
    } catch (e) { setError(e instanceof Error ? e.message : "Non riesco ad aggiornare il profilo."); }
    finally { setBusy(false); }
  };

  const savePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!session) return;
    if (newPassword.length < 8) { setError("La password deve contenere almeno 8 caratteri."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const updated = await updateSamuelPassword(session, newPassword);
      acceptSession(updated);
      setNewPassword("");
      setRecoveryMode(false);
      window.history.replaceState({}, "", "/area-utente");
      setNotice("Password aggiornata correttamente.");
    } catch (e) { setError(e instanceof Error ? e.message : "Non riesco ad aggiornare la password."); }
    finally { setBusy(false); }
  };

  if (!ready) return <main className="samuel-account-page"><header className="samuel-account-topbar"><a href="/">samuel<span>.</span></a><a href="/">Torna a Samuel</a></header><div className="samuel-account-loading">Prepariamo il tuo spazio personale…</div></main>;
  if (!session) return <main className="samuel-account-page"><header className="samuel-account-topbar"><a href="/">samuel<span>.</span></a><a href="/">Torna a Samuel</a></header>{offline && <div className="samuel-account-offline" role="status"><b>Connessione assente</b><span>Per accedere al tuo account serve una connessione internet. Riprova quando torni online.</span></div>}<div className="samuel-account-auth-layout"><div className="samuel-account-intro"><span>IL TUO SPAZIO PERSONALE</span><h1>La tua vita,<br/><em>più semplice.</em></h1><p>Un unico accesso per le tue aree personali. Le tue attività, sempre organizzate.</p></div><AuthPanel onAuthenticated={acceptSession}/></div><div className="samuel-account-trust"><span>01 · UN SOLO ACCOUNT</span><span>02 · DATI PERSONALI PROTETTI</span><span>03 · ACCESSO SU OGNI DISPOSITIVO</span></div></main>;

  return <main className="samuel-account-page">
    <header className="samuel-account-topbar"><a href="/">samuel<span>.</span></a><a href="/">Torna a Samuel</a></header>
    <div className="samuel-account-dashboard">
    <div className="samuel-account-intro"><span>IL TUO SPAZIO PERSONALE</span><h1>La tua area<br/><em>utente.</em></h1><p>Gestisci il profilo e la sicurezza del tuo account Samuel.</p></div>
    <section className="samuel-account-card">
      <div className="samuel-account-identity"><div className="samuel-account-avatar">{(name || session.user.email || "S").slice(0,1).toUpperCase()}</div><div><b>{name || "Il tuo account"}</b><span>{session.user.email}</span></div></div>
      <form className="samuel-auth-form" onSubmit={saveProfile}><label>Nome visualizzato<input value={name} onChange={e => setName(e.target.value)} minLength={2} maxLength={60} required placeholder="Il tuo nome"/></label><button className="samuel-auth-submit" disabled={busy}>Salva profilo</button></form>
      <div className="samuel-account-links"><a href="/?section=Finanze">Le mie finanze <span>↗</span></a><a href="/?section=Coinquilini">Coinquilini <span>↗</span></a></div>
    </section>
    <section className="samuel-account-card"><div className="samuel-auth-kicker">SICUREZZA</div><h2>{recoveryMode ? "Scegli una nuova password" : "Cambia password"}</h2><form className="samuel-auth-form" onSubmit={savePassword}><label>Nuova password<input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} minLength={8} required autoComplete="new-password" placeholder="Almeno 8 caratteri"/></label><button className="samuel-auth-submit" disabled={busy}>Aggiorna password</button></form></section>
    {error && <p className="samuel-auth-error" role="alert">{error}</p>}
    {notice && <p className="samuel-auth-notice" role="status">{notice}</p>}
    <button className="samuel-account-signout" onClick={() => { void signOutSamuel(session).then(() => { setSession(null); setName(""); }); }}>Esci dal tuo account</button>
    </div>
  </main>;
}
