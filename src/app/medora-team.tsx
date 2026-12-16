"use client";

import { useCallback, useEffect, useState } from "react";
import { medoraSupabase } from "@/lib/medora-client";

export type TeamRole = "owner" | "admin" | "professional" | "assistant" | "read_only";
type TeamMember = {
  subject: string;
  email: string;
  role: TeamRole;
  status: "active" | "invited" | "suspended";
  createdAt: string;
};
type EditableRole = Exclude<TeamRole, "owner">;

const roleLabels: Record<TeamRole, string> = {
  owner: "Proprietario",
  admin: "Amministratore",
  professional: "Professionista",
  assistant: "Assistente",
  read_only: "Sola lettura",
};

async function accessToken() {
  const { data, error } = await medoraSupabase.auth.getSession();
  if (error || !data.session?.access_token) throw new Error("Accedi nuovamente al tuo account.");
  return data.session.access_token;
}

export default function MedoraTeam({
  organizationId,
  actorRole,
}: {
  organizationId: string;
  actorRole: TeamRole;
}) {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<EditableRole>("professional");
  const [busy, setBusy] = useState(false);
  const [busySubject, setBusySubject] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const canManage = actorRole === "owner" || actorRole === "admin";
  const isOwner = actorRole === "owner";

  const loadMembers = useCallback(async () => {
    const token = await accessToken();
    const response = await fetch(
      `/api/medora/team?organizationId=${encodeURIComponent(organizationId)}`,
      { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" },
    );
    const payload = await response.json().catch(() => null) as { members?: TeamMember[]; error?: string } | null;
    if (!response.ok || !payload?.members) throw new Error(payload?.error ?? "Non è stato possibile leggere i collaboratori.");
    setMembers(payload.members);
  }, [organizationId]);

  useEffect(() => {
    let active = true;
    setMembers([]);
    setError("");
    accessToken()
      .then(async (token) => {
        const response = await fetch(
          `/api/medora/team?organizationId=${encodeURIComponent(organizationId)}`,
          { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" },
        );
        const payload = await response.json().catch(() => null) as { members?: TeamMember[]; error?: string } | null;
        if (!response.ok || !payload?.members) throw new Error(payload?.error ?? "Non è stato possibile leggere i collaboratori.");
        if (active) setMembers(payload.members);
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : "Elenco collaboratori non disponibile.");
      });
    return () => { active = false; };
  }, [organizationId]);

  async function invite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManage || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const token = await accessToken();
      const response = await fetch("/api/medora/team", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ organizationId, email: email.trim().toLowerCase(), role }),
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as { error?: string; emailSent?: boolean } | null;
      if (!response.ok) throw new Error(payload?.error ?? "Non è stato possibile aggiungere il collaboratore.");
      setEmail("");
      setMessage(payload?.emailSent
        ? "Invito inviato via email. Il collaboratore deve confermare l'indirizzo e accedere."
        : "Accesso aggiunto a un account già esistente. Avvisa il collaboratore di accedere nuovamente.");
      await loadMembers();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Invito non riuscito.");
    } finally {
      setBusy(false);
    }
  }

  async function updateRole(subject: string, nextRole: EditableRole) {
    if (!canManage || busySubject) return;
    setBusySubject(subject);
    setError("");
    setMessage("");
    try {
      const token = await accessToken();
      const response = await fetch("/api/medora/team", {
        method: "PATCH",
        headers: { "content-type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ organizationId, subject, role: nextRole }),
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error ?? "Non è stato possibile aggiornare il ruolo.");
      setMessage("Ruolo aggiornato.");
      await loadMembers();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Aggiornamento non riuscito.");
    } finally {
      setBusySubject("");
    }
  }

  async function removeMember(member: TeamMember) {
    if (!isOwner || busySubject || member.role === "owner") return;
    if (!window.confirm(`Vuoi rimuovere ${member.email} dallo studio? Non potrà più accedere ai dati dello studio.`)) return;
    setBusySubject(member.subject);
    setError("");
    setMessage("");
    try {
      const token = await accessToken();
      const response = await fetch("/api/medora/team", {
        method: "DELETE",
        headers: { "content-type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ organizationId, subject: member.subject }),
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error ?? "Non è stato possibile rimuovere il collaboratore.");
      setMessage("Collaboratore rimosso dallo studio.");
      await loadMembers();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Rimozione non riuscita.");
    } finally {
      setBusySubject("");
    }
  }

  return (
    <section className="account-live-card account-live-secondary medora-team-card">
      <div className="account-live-heading">
        <div><h2>Collaboratori dello studio</h2><p>Gestisci chi può accedere e quali attività può svolgere.</p></div>
      </div>
      {canManage && (
        <form className="account-live-form medora-team-invite" onSubmit={invite}>
          <label>Email del collaboratore
            <input type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="collaboratore@studio.it" />
          </label>
          <label>Ruolo
            <select value={role} onChange={(event) => setRole(event.target.value as EditableRole)}>
              <option value="professional">Professionista</option>
              <option value="assistant">Assistente</option>
              <option value="read_only">Sola lettura</option>
              <option value="admin">Amministratore</option>
            </select>
          </label>
          <button className="account-live-primary" type="submit" disabled={busy || !email.trim()}>
            {busy ? "Invio in corso…" : "Aggiungi collaboratore"}
          </button>
          <p className="account-live-hint">Gli amministratori possono gestire i collaboratori, ma solo il proprietario può rimuoverli o trasferire la proprietà.</p>
        </form>
      )}
      {error && <p className="account-live-error" role="alert">{error}</p>}
      {message && <p className="account-live-success" role="status">{message}</p>}
      <div className="medora-team-list" aria-live="polite">
        {members.map((member) => (
          <div className="medora-team-member" key={member.subject}>
            <div className="medora-team-member-copy">
              <b>{member.email}</b>
              <small>{roleLabels[member.role]} · {member.status === "active" ? "Accesso attivo" : member.status === "invited" ? "Invito in attesa" : "Accesso sospeso"}</small>
            </div>
            {canManage && member.role !== "owner" && (
              <div className="medora-team-member-actions">
                <select
                  aria-label={`Ruolo di ${member.email}`}
                  value={member.role}
                  disabled={busySubject === member.subject}
                  onChange={(event) => void updateRole(member.subject, event.target.value as EditableRole)}
                >
                  <option value="admin">Amministratore</option>
                  <option value="professional">Professionista</option>
                  <option value="assistant">Assistente</option>
                  <option value="read_only">Sola lettura</option>
                </select>
                {isOwner && <button type="button" className="account-live-reset" onClick={() => void removeMember(member)} disabled={busySubject === member.subject}>Rimuovi</button>}
              </div>
            )}
          </div>
        ))}
        {members.length === 0 && !error && <p className="account-live-hint">Nessun collaboratore trovato.</p>}
      </div>
      <p className="account-live-hint">I permessi vengono verificati anche dal server. Il proprietario non può essere rimosso da questa schermata.</p>
    </section>
  );
}
