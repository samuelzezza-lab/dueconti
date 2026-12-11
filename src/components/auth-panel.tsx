"use client";

import { useEffect, useRef, useState } from "react";
import { clearGuestSession } from "@/lib/guest-session";
import {
  completeSamuelAuthRedirect,
  sendPasswordReset,
  signInWithEmail,
  isGoogleProviderEnabled,
  signInWithGoogle,
  signUpWithEmail,
  type SamuelSession,
} from "@/lib/samuel-auth";

export default function AuthPanel({ onAuthenticated, compact = false }: {
  onAuthenticated: (session: SamuelSession) => void;
  compact?: boolean;
}) {
  const [mode, setMode] = useState<"login" | "signup" | "recovery">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const submitLock = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [googleStatus, setGoogleStatus] = useState<"checking" | "enabled" | "disabled" | "unavailable">("checking");

  useEffect(() => {
    let active = true;
    void isGoogleProviderEnabled().then(enabled => { if (active) setGoogleStatus(enabled ? "enabled" : "disabled"); }).catch(() => { if (active) setGoogleStatus("unavailable"); });
    void completeSamuelAuthRedirect().then(session => {
      if (active && session) acceptAuthenticated(session);
    }).catch(e => {
      if (active) setError(e instanceof Error ? e.message : "Accesso Google non riuscito.");
    });
    return () => { active = false; };
  }, [onAuthenticated]);

  const acceptAuthenticated = (session: SamuelSession) => {
    clearGuestSession();
    window.dispatchEvent(new Event("samuel:authenticated"));
    onAuthenticated(session);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitLock.current) return;
    submitLock.current = true;
    setBusy(true); setError(""); setNotice("");
    try {
      if (mode === "recovery") {
        await sendPasswordReset(email);
        setNotice("Se l'indirizzo è registrato, riceverai un'email con il link per reimpostare la password.");
      } else if (mode === "signup") {
        if (password.length < 10) throw new Error("La password deve contenere almeno 10 caratteri.");
        const result = await signUpWithEmail(email, password, displayName);
        if (result.session) acceptAuthenticated(result.session);
        else setNotice("Account creato. Controlla la tua casella email e conferma l'indirizzo prima di accedere.");
      } else {
        acceptAuthenticated(await signInWithEmail(email, password));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Non riesco a completare l'operazione.");
    } finally { submitLock.current = false; setBusy(false); }
  };

  return <section className={"samuel-auth-card" + (compact ? " samuel-auth-compact" : "")}>
    <div className="samuel-auth-brandline"><span className="samuel-auth-brandmark">s<span>.</span></span><span>IL TUO ACCOUNT SAMUEL</span></div>
    <div className="samuel-auth-kicker">{mode === "signup" ? "INIZIA IN POCHI SECONDI" : mode === "recovery" ? "RECUPERO ACCOUNT" : "BENTORNATO"}</div>
    <h2>{mode === "signup" ? "Entra nella community." : mode === "recovery" ? "Ritrova il tuo accesso." : "Tutto al tuo posto."}</h2>
    <p>{mode === "signup" ? "Un solo account per gestire le tue finanze e organizzare la vita in casa." : mode === "recovery" ? "Inserisci la tua email: ti guideremo a creare una nuova password." : "Accedi a Samuel e riprendi da dove avevi lasciato, su ogni dispositivo."}</p>
    {mode !== "recovery" && <>
      <button type="button" className="samuel-google-button" disabled={busy || googleStatus !== "enabled"} onClick={async () => { if (submitLock.current || googleStatus !== "enabled") return; submitLock.current = true; setBusy(true); setError(""); try { await signInWithGoogle(); } catch (e) { setError(e instanceof Error ? e.message : "Accesso Google non riuscito."); } finally { submitLock.current = false; setBusy(false); } }}>
        <span className="samuel-google-mark">G</span> {googleStatus === "checking" ? "Verifica accesso Google…" : googleStatus === "enabled" ? "Continua con Google" : "Accesso Google non disponibile"}
      </button>
      {googleStatus === "disabled" && <small role="status" style={{display:"block",marginTop:8,color:"#8a5a16"}}>Google non è ancora attivato nelle impostazioni di autenticazione. Puoi registrarti o accedere con email e password.</small>}
      {googleStatus === "unavailable" && <small role="status" style={{display:"block",marginTop:8,color:"#8a5a16"}}>Non riusciamo a verificare Google in questo momento. Riprova tra poco oppure usa email e password.</small>}
    </>}
    {mode !== "recovery" && <div className="samuel-auth-divider"><span>oppure con email</span></div>}
    <form onSubmit={submit} className="samuel-auth-form">
      {mode === "signup" && <label>Nome visualizzato<input value={displayName} onChange={e => setDisplayName(e.target.value)} minLength={2} maxLength={60} autoComplete="name" required placeholder="Come vuoi essere chiamato"/></label>}
      <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required placeholder="nome@esempio.it"/></label>
      {mode !== "recovery" && <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} minLength={mode === "signup" ? 10 : 1} autoComplete={mode === "signup" ? "new-password" : "current-password"} required placeholder={mode === "signup" ? "Almeno 10 caratteri" : "La tua password"}/></label>}
      <button className="samuel-auth-submit" disabled={busy}>{busy ? "Attendi…" : mode === "signup" ? "Crea account" : mode === "recovery" ? "Invia link di recupero" : "Accedi"}</button>
    </form>
    {error && <p className="samuel-auth-error" role="alert">{error}</p>}
    {notice && <p className="samuel-auth-notice" role="status">{notice}</p>}
    <div className="samuel-auth-links">
      {mode === "login" && <><button type="button" disabled={busy} onClick={() => { setMode("signup"); setError(""); setNotice(""); }}>Crea un account</button><button type="button" disabled={busy} onClick={() => { setMode("recovery"); setError(""); setNotice(""); }}>Password dimenticata?</button></>}
      {mode !== "login" && <button type="button" disabled={busy} onClick={() => { setMode("login"); setError(""); setNotice(""); }}>Hai già un account? Accedi</button>}
    </div>
    <small>La password è gestita da Supabase Auth e non viene salvata in chiaro da Samuel.</small>
  </section>;
}
