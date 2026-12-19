"use client";

import { useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { medoraSupabase } from "@/lib/medora-client";
import MedoraPrivacySettings from "./medora-privacy-settings";
import MedoraDepartments from "./medora-departments";
import MedoraMfaSetup from "./medora-mfa-setup";

type Studio = {
  organization_id: string;
  display_name: string;
  role: string;
  sector_id?: string | null;
};

type Invitation = {
  id: string;
  email: string;
  role: string;
  created_at: string;
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
};

function roleLabel(role: string) {
  if (role === "owner") return "Proprietario";
  if (role === "admin") return "Amministratore";
  if (role === "professional") return "Professionista";
  if (role === "assistant") return "Assistente";
  if (role === "read_only") return "Sola lettura";
  return "Collaboratore";
}

function readableError(message: string) {
  if (/Invalid login credentials/i.test(message)) return "Email o password non corretti.";
  if (/Email not confirmed/i.test(message)) return "Prima conferma l'indirizzo email dal messaggio che ti abbiamo inviato.";
  if (/already registered/i.test(message)) return "Questa email è già registrata. Accedi con la tua password.";
  if (/Password should be at least/i.test(message)) return "La password deve contenere almeno 12 caratteri.";
  if (/rate limit/i.test(message)) return "Hai effettuato troppe richieste. Attendi qualche minuto e riprova.";
  return "Non è stato possibile completare l'operazione. Controlla i dati e riprova.";
}

function readStoredInviteToken() {
  try { return window.sessionStorage.getItem("sanita360.teamInviteToken"); }
  catch { return null; }
}

function storeInviteToken(token: string) {
  try { window.sessionStorage.setItem("sanita360.teamInviteToken", token); }
  catch { /* The in-memory state still preserves the token until navigation. */ }
}

function clearStoredInviteToken() {
  try { window.sessionStorage.removeItem("sanita360.teamInviteToken"); }
  catch { /* A revoked one-time token remains unusable even if local cleanup fails. */ }
}

export default function MedoraAccount({
  sectorId,
  onStudioSelected,
  passwordRecoveryRequested = false,
  onPasswordRecoveryComplete,
}: {
  sectorId: string;
  onStudioSelected: (organizationId: string | null) => void;
  passwordRecoveryRequested?: boolean;
  onPasswordRecoveryComplete: () => void;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [recoveryMode, setRecoveryMode] = useState(passwordRecoveryRequested);

  useEffect(() => {
    if (passwordRecoveryRequested) setRecoveryMode(true);
  }, [passwordRecoveryRequested]);
  const [newPassword, setNewPassword] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ssoDomain, setSsoDomain] = useState("");
  const [studioName, setStudioName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "professional" | "assistant" | "read_only">("professional");
  const [inviteLink, setInviteLink] = useState("");
  const [pendingInviteToken, setPendingInviteToken] = useState<string | null>(null);
  const acceptingInviteToken = useRef<string | null>(null);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [studios, setStudios] = useState<Studio[]>([]);
  const [selectedStudioId, setSelectedStudioId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const currentUrl = new URL(window.location.href);
    const queryToken = currentUrl.searchParams.get("teamInvite");
    const hashParams = new URLSearchParams(currentUrl.hash.replace(/^#/, ""));
    const hashToken = hashParams.get("teamInvite");
    const storedToken = readStoredInviteToken();
    const token = queryToken || hashToken || storedToken;

    if (queryToken) currentUrl.searchParams.delete("teamInvite");
    if (hashToken) {
      hashParams.delete("teamInvite");
      currentUrl.hash = hashParams.toString();
    }
    if (queryToken || hashToken) {
      window.history.replaceState({}, "", currentUrl.pathname + currentUrl.search + currentUrl.hash);
    }

    if (token && /^[A-Za-z0-9_-]{40,64}$/.test(token)) {
      storeInviteToken(token);
      setPendingInviteToken(token);
    } else if (token) {
      clearStoredInviteToken();
      setError("Il link di invito non è valido.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    medoraSupabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setLoadingSession(false);
      }
    }).catch(() => {
      if (active) {
        setError("Non riesco a verificare l'accesso. Controlla la connessione e riprova.");
        setLoadingSession(false);
      }
    });
    const { data: listener } = medoraSupabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") setRecoveryMode(true);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadStudios() {
      if (!session) {
        setStudios([]);
        setSelectedStudioId("");
        onStudioSelected(null);
        return;
      }
      if (pendingInviteToken && acceptingInviteToken.current !== pendingInviteToken) {
        acceptingInviteToken.current = pendingInviteToken;
        try {
          const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pendingInviteToken));
          const tokenHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
          const { error: inviteError } = await medoraSupabase.schema("medora").rpc("accept_team_invitation", {
            p_token_sha256: tokenHash,
          });
          if (!active) return;
          if (inviteError) {
            setError("Invito non valido, scaduto o associato a un'altra email. Accedi con l'indirizzo invitato.");
          } else {
            clearStoredInviteToken();
            setPendingInviteToken(null);
            setMessage("Invito accettato. Ora fai parte dello studio.");
          }
        } catch {
          if (active) setError("Non è stato possibile verificare l'invito. Controlla la connessione e riprova.");
        } finally {
          acceptingInviteToken.current = null;
        }
      }
      const { data, error: loadError } = sectorId === "health"
        ? await medoraSupabase.schema("medora").rpc("list_my_studios")
        : await medoraSupabase.schema("medora").rpc("list_my_workpilot_studios");
      if (!active) return;
      if (loadError) {
        setError("Non riesco a leggere il tuo studio. Riprova tra poco.");
        return;
      }
      const allStudios = (data ?? []) as Studio[];
      const available = sectorId === "health"
        ? allStudios
        : sectorId ? allStudios.filter((item) => item.sector_id === sectorId) : allStudios;
      setStudios(available);
      if (available.length > 0) {
        const selected = available.find((item) => item.organization_id === selectedStudioId) ?? available[0];
        setSelectedStudioId(selected.organization_id);
        onStudioSelected(selected.organization_id);
      } else {
        setSelectedStudioId("");
        onStudioSelected(null);
      }
    }
    void loadStudios();
    return () => { active = false; };
  }, [session?.access_token, onStudioSelected, pendingInviteToken, selectedStudioId, sectorId]);

  useEffect(() => {
    let active = true;
    async function loadInvitations() {
      const role = studios.find((studio) => studio.organization_id === selectedStudioId)?.role;
      if (!session || !selectedStudioId || (role !== "owner" && role !== "admin")) {
        setInvitations([]);
        return;
      }
      try {
        const response = await fetch("/api/medora/team-invitations?organizationId=" + encodeURIComponent(selectedStudioId), {
          headers: { Authorization: "Bearer " + session.access_token },
          cache: "no-store",
        });
        const result = await response.json() as { invitations?: Invitation[] };
        if (active && response.ok) setInvitations(result.invitations ?? []);
      } catch {
        if (active) setError("Non è stato possibile caricare gli inviti dello studio.");
      }
    }
    void loadInvitations();
    return () => { active = false; };
  }, [session?.access_token, selectedStudioId, studios]);

  async function refreshInvitations() {
    if (!session || !selectedStudioId) return;
    try {
      const response = await fetch("/api/medora/team-invitations?organizationId=" + encodeURIComponent(selectedStudioId), {
        headers: { Authorization: "Bearer " + session.access_token },
        cache: "no-store",
      });
      const result = await response.json() as { invitations?: Invitation[] };
      if (response.ok) setInvitations(result.invitations ?? []);
      else setError("Invito creato, ma non è stato possibile aggiornare l'elenco.");
    } catch {
      setError("Invito creato, ma non è stato possibile aggiornare l'elenco.");
    }
  }

  async function revokeInvitation(invitationId: string) {
    if (!session || !selectedStudioId) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/medora/team-invitations", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + session.access_token,
        },
        body: JSON.stringify({ organizationId: selectedStudioId, invitationId }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Non è stato possibile revocare l'invito.");
      setInvitations((current) => current.map((item) =>
        item.id === invitationId ? { ...item, revoked_at: new Date().toISOString() } : item
      ));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Non è stato possibile revocare l'invito.");
    } finally {
      setBusy(false);
    }
  }

  async function submitAccess(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (password.length < 12) {
        setError("Per proteggere l'account, usa una password di almeno 12 caratteri.");
        return;
      }
      if (mode === "signup") {
        const { data, error: authError } = await medoraSupabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            emailRedirectTo: (() => {
              const redirect = new URL("/?account=confirm", window.location.origin);
              const invite = pendingInviteToken
                || readStoredInviteToken()
                || new URLSearchParams(window.location.search).get("teamInvite")
                || new URLSearchParams(window.location.hash.replace(/^#/, "")).get("teamInvite");
              if (invite) redirect.searchParams.set("teamInvite", invite);
              return redirect.toString();
            })(),
          },
        });
        if (authError) throw authError;
        if (data.session) {
          setMessage("Account creato. Ora crea lo studio per iniziare.");
        } else {
          setMessage("Ti abbiamo inviato un'email. Conferma l'indirizzo, poi torna qui e accedi.");
          setMode("login");
        }
      } else {
        const { error: authError } = await medoraSupabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (authError) throw authError;
        setMessage("Accesso effettuato.");
        setPassword("");
      }
    } catch (caught) {
      setError(readableError(caught instanceof Error ? caught.message : ""));
    } finally {
      setBusy(false);
    }
  }

  async function signInWithEnterpriseSso() {
    const domain = ssoDomain.trim().toLowerCase();
    if (!/^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) {
      setError("Inserisci il dominio aziendale valido fornito dal reparto IT.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { data, error: ssoError } = await medoraSupabase.auth.signInWithSSO({
        domain,
        options: { redirectTo: window.location.origin + "/?account=sso" },
      });
      if (ssoError) throw ssoError;
      if (!data?.url) throw new Error("SSO non configurato per questo dominio.");
      window.location.assign(data.url);
    } catch (caught) {
      setError(readableError(caught instanceof Error ? caught.message : ""));
      setBusy(false);
    }
  }

  async function createStudio(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (!sectorId) throw new Error("Seleziona prima il settore professionale.");
      const { data, error: createError } = sectorId === "health"
        ? await medoraSupabase.schema("medora").rpc("bootstrap_my_studio", { p_display_name: studioName.trim() })
        : await medoraSupabase.schema("medora").rpc("bootstrap_my_workpilot_studio", { p_display_name: studioName.trim(), p_sector_id: sectorId });
      if (createError) throw createError;
      const created = (data ?? []) as Studio[];
      if (!created[0]?.organization_id) throw new Error("Studio non creato");
      setStudios(created);
      setSelectedStudioId(created[0].organization_id);
      onStudioSelected(created[0].organization_id);
      setMessage("Studio creato. L'agenda può ora salvare gli appuntamenti.");
    } catch (caught) {
      const text = caught instanceof Error ? caught.message : "";
      if (/already has an invitation|already associated|already exists/i.test(text)) {
        setError("Questo account ha già uno studio o un invito. Seleziona lo studio oppure chiedi al proprietario di aggiungerti.");
      } else if (/Studio non accessibile/i.test(text)) {
        setError("Non hai accesso a questo studio.");
      } else {
        setError(readableError(text));
      }
    } finally {
      setBusy(false);
    }
  }

  async function createTeamInvitation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !selectedStudioId) return;
    setBusy(true);
    setError("");
    setMessage("");
    setInviteLink("");
    try {
      const response = await fetch("/api/medora/team-invitations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + session.access_token,
        },
        body: JSON.stringify({
          organizationId: selectedStudioId,
          email: inviteEmail.trim().toLowerCase(),
          role: inviteRole,
        }),
      });
      const result = await response.json() as { invitationUrl?: string; message?: string; error?: string };
      if (!response.ok || !result.invitationUrl) throw new Error(result.error || "Invito non creato.");
      setInviteLink(result.invitationUrl);
      setInviteEmail("");
      setMessage(result.message || "Invito creato.");
      await refreshInvitations();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Non è stato possibile creare l'invito.");
    } finally {
      setBusy(false);
    }
  }

  async function copyInvitationLink() {
    if (!inviteLink) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard unavailable");
      await navigator.clipboard.writeText(inviteLink);
      setMessage("Link copiato. Condividilo solo con la persona invitata.");
    } catch {
      setMessage("Copia non disponibile: seleziona il link nel campo e copialo manualmente.");
    }
  }

  async function requestPasswordReset() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error: resetError } = await medoraSupabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: window.location.origin + "/?account=recovery",
      });
      if (resetError) throw resetError;
      setMessage("Se l'indirizzo è registrato, riceverai un'email con il link per scegliere una nuova password.");
    } catch (caught) {
      setError(readableError(caught instanceof Error ? caught.message : ""));
    } finally {
      setBusy(false);
    }
  }

  async function saveNewPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword.length < 12) {
      setError("La nuova password deve contenere almeno 12 caratteri.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error: updateError } = await medoraSupabase.auth.updateUser({ password: newPassword });
      if (updateError) throw updateError;
      const { error: signOutError } = await medoraSupabase.auth.signOut({ scope: "global" });
      if (signOutError) throw signOutError;
      setRecoveryMode(false);
      onPasswordRecoveryComplete();
      setMode("login");
      setNewPassword("");
      setPassword("");
      setMessage("Password aggiornata. Tutte le sessioni precedenti sono state revocate. Accedi di nuovo.");
    } catch (caught) {
      setError(readableError(caught instanceof Error ? caught.message : ""));
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error: signOutError } = await medoraSupabase.auth.signOut({ scope: "local" });
      if (signOutError) throw signOutError;
    } catch {
      setError("Non è stato possibile uscire. Riprova.");
    } finally {
      setBusy(false);
    }
  }

  async function revokeAllSessions() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error: signOutError } = await medoraSupabase.auth.signOut({ scope: "global" });
      if (signOutError) throw signOutError;
      setMessage("Tutte le sessioni di questo account sono state revocate.");
    } catch {
      setError("Non è stato possibile revocare tutte le sessioni. Riprova.");
    } finally {
      setBusy(false);
    }
  }

  function selectStudio(value: string) {
    setSelectedStudioId(value);
    onStudioSelected(value || null);
  }

  const activeStudio = studios.find((studio) => studio.organization_id === selectedStudioId) ?? null;

  if (loadingSession) {
    return <section className="account-live-card"><p>Controllo dell'accesso in corso…</p></section>;
  }

  return (
    <div className="medora-account-live">
      {recoveryMode ? (
        <section className="account-live-card">
          <h2>Scegli una nuova password</h2>
          <p>Inserisci una password nuova di almeno 12 caratteri.</p>
          <form className="account-live-form" onSubmit={saveNewPassword}>
            <label>Nuova password<input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></label>
            {error && <p className="account-live-error" role="alert">{error}</p>}
            <button className="account-live-primary" type="submit" disabled={busy}>{busy ? "Aggiornamento…" : "Salva nuova password"}</button>
          </form>
        </section>
      ) : !session ? (
        <section className="account-live-card">
          <div className="account-live-heading">
            <span className="account-live-icon">○</span>
            <div><h2>{mode === "signup" ? "Crea il tuo account" : "Accedi al tuo account"}</h2><p>Il tuo spazio personale e l'agenda dello studio, sempre disponibili dopo l'accesso.</p></div>
          </div>
          <div className="account-live-switch" role="group" aria-label="Tipo di accesso">
            <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => {setMode("signup");setError("");setMessage("");}}>Crea account</button>
            <button type="button" className={mode === "login" ? "active" : ""} onClick={() => {setMode("login");setError("");setMessage("");}}>Accedi</button>
          </div>
          <form className="account-live-form" onSubmit={submitAccess}>
            <label>Email
              <input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nome@studio.it" />
            </label>
            <label>Password
              <input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} required minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Almeno 12 caratteri" />
            </label>
            {mode === "signup" && <p className="account-live-hint">Dopo la registrazione potresti dover confermare l'email prima di accedere.</p>}
            {error && <p className="account-live-error" role="alert">{error}</p>}
            {message && <p className="account-live-success" role="status">{message}</p>}
            <button className="account-live-primary" type="submit" disabled={busy}>{busy ? "Attendi…" : mode === "signup" ? "Crea account" : "Accedi"}</button>
          </form>
          {mode === "login" && <button type="button" className="account-live-reset" onClick={requestPasswordReset} disabled={busy || !email.trim()}>Ho dimenticato la password</button>}
          {mode === "login" && process.env.NEXT_PUBLIC_MEDORA_ENTERPRISE_SSO_ENABLED === "true" && (
            <div className="account-live-form">
              <label>Dominio aziendale
                <input type="text" autoComplete="organization" maxLength={253} value={ssoDomain} onChange={(event) => setSsoDomain(event.target.value)} placeholder="azienda.it" />
              </label>
              <button type="button" className="account-live-primary" onClick={signInWithEnterpriseSso} disabled={busy || !ssoDomain.trim()}>
                {busy ? "Connessione…" : "Accedi con account aziendale"}
              </button>
              <p className="account-live-hint">Disponibile solo se il reparto IT ha configurato il Single Sign-On per il dominio dell'organizzazione.</p>
            </div>
          )}
          <p className="account-live-privacy">Non usare qui informazioni sanitarie o dati identificativi dei pazienti.</p>
        </section>
      ) : (
        <>
          <section className="account-live-card">
            <div className="account-live-heading">
              <span className="account-live-icon">✓</span>
              <div><h2>Account collegato</h2><p>{session.user.email}</p></div>
              <button type="button" className="account-live-signout" onClick={signOut} disabled={busy}>Esci da questo dispositivo</button>
              <button type="button" className="account-live-signout" onClick={revokeAllSessions} disabled={busy}>Disconnetti tutti i dispositivi</button>
            </div>
            {studios.length > 1 && (
              <label className="account-live-studio-select">Studio attivo
                <select value={selectedStudioId} onChange={(event) => selectStudio(event.target.value)}>
                  {studios.map((studio) => <option key={studio.organization_id} value={studio.organization_id}>{studio.display_name} · {roleLabel(studio.role)}</option>)}
                </select>
              </label>
            )}
            {studios.length === 1 && <div className="account-live-studio"><span>Studio</span><b>{studios[0].display_name}</b><small>Ruolo: {roleLabel(studios[0].role)}</small></div>}
            {studios.length === 0 && !sectorId && <p className="account-live-hint">Per creare uno spazio di lavoro, scegli prima il settore dalla schermata iniziale.</p>}
          {studios.length === 0 && sectorId && (
              <form className="account-live-form" onSubmit={createStudio}>
                <h3>Crea lo spazio del tuo studio</h3>
                <p>Il primo account diventa proprietario dello studio.</p>
                <label>Nome dello studio
                  <input value={studioName} onChange={(event) => setStudioName(event.target.value)} required minLength={2} maxLength={120} placeholder="Es. Studio medico Rossi" />
                </label>
                {error && <p className="account-live-error" role="alert">{error}</p>}
                {message && <p className="account-live-success" role="status">{message}</p>}
                <button className="account-live-primary" type="submit" disabled={busy}>{busy ? "Creazione in corso…" : "Crea il mio studio"}</button>
              </form>
            )}
            {studios.length > 0 && message && <p className="account-live-success" role="status">{message}</p>}
            {studios.length > 0 && error && <p className="account-live-error" role="alert">{error}</p>}
          </section>
          {selectedStudioId && sectorId === "health" && <MedoraMfaSetup />}
          {selectedStudioId && sectorId === "health" && <MedoraPrivacySettings
            organizationId={selectedStudioId}
            canEdit={activeStudio?.role === "owner" || activeStudio?.role === "admin"}
          />}
          {selectedStudioId && sectorId === "health" && session &&
            (activeStudio?.role === "owner" || activeStudio?.role === "admin") && (
              <MedoraDepartments
                organizationId={selectedStudioId}
                accessToken={session.access_token}
              />
            )}
          {selectedStudioId && (activeStudio?.role === "owner" || activeStudio?.role === "admin") && (
            <section className="account-live-card account-live-secondary">
              <h2>Invita un collaboratore</h2>
              <p>Il link è personale, valido 7 giorni e utilizzabile una sola volta. La persona deve registrarsi o accedere con la stessa email a cui è stato destinato l'invito.</p>
              <form className="account-live-form" onSubmit={createTeamInvitation}>
                <label>Email del collaboratore
                  <input type="email" autoComplete="email" required maxLength={254} value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="collaboratore@studio.it" />
                </label>
                <label>Ruolo
                  <select value={inviteRole} onChange={(event) => setInviteRole(event.target.value as typeof inviteRole)}>
                    {activeStudio.role === "owner" && <option value="admin">Amministratore</option>}
                    <option value="professional">Professionista</option>
                    <option value="assistant">Assistente</option>
                    <option value="read_only">Sola lettura</option>
                  </select>
                </label>
                {inviteLink && <label>Link personale da condividere
                  <input readOnly value={inviteLink} onFocus={(event) => event.currentTarget.select()} />
                </label>}
                {inviteLink && <button type="button" className="account-live-primary" onClick={() => void copyInvitationLink()}>Copia link invito</button>}
                {error && <p className="account-live-error" role="alert">{error}</p>}
                {message && <p className="account-live-success" role="status">{message}</p>}
                <button className="account-live-primary" type="submit" disabled={busy || !inviteEmail.trim()}>{busy ? "Creazione invito…" : "Crea link invito"}</button>
              </form>
              <h3>Inviti dello studio</h3>
              {invitations.length === 0 ? <p>Nessun invito registrato.</p> : (
                <ul>
                  {invitations.map((invitation) => {
                    const status = invitation.accepted_at ? "Accettato" : invitation.revoked_at ? "Revocato" : new Date(invitation.expires_at).getTime() <= Date.now() ? "Scaduto" : "In attesa";
                    return <li key={invitation.id}>
                      <strong>{invitation.email}</strong> · {roleLabel(invitation.role)} · {status}
                      <small>Scadenza: {new Date(invitation.expires_at).toLocaleString("it-IT")}</small>
                      {!invitation.accepted_at && !invitation.revoked_at && status === "In attesa" && (
                        <button type="button" disabled={busy} onClick={() => void revokeInvitation(invitation.id)}>Revoca invito</button>
                      )}
                    </li>;
                  })}
                </ul>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
