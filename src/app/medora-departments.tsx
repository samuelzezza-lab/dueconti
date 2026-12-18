"use client";

import { useCallback, useEffect, useState } from "react";

type Professional = { user_subject: string; email: string; role: string };
type Assignment = { department_id: string; user_subject: string };

type Department = {
  id: string;
  name: string;
  unit_code: string | null;
  active: boolean;
  created_at: string;
};

export default function MedoraDepartments({
  organizationId,
  accessToken,
}: {
  organizationId: string;
  accessToken: string;
}) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [selectedProfessional, setSelectedProfessional] = useState("");
  const [name, setName] = useState("");
  const [unitCode, setUnitCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadDepartments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        "/api/medora/departments?organizationId=" + encodeURIComponent(organizationId),
        { headers: { Authorization: "Bearer " + accessToken }, cache: "no-store" },
      );
      const result = await response.json() as { departments?: Department[]; professionals?: Professional[]; assignments?: Assignment[]; error?: string };
      if (!response.ok) throw new Error(result.error || "Non è stato possibile caricare i reparti.");
      const nextDepartments = Array.isArray(result.departments) ? result.departments : [];
      setDepartments(nextDepartments);
      setProfessionals(Array.isArray(result.professionals) ? result.professionals : []);
      setAssignments(Array.isArray(result.assignments) ? result.assignments : []);
      setSelectedDepartment((current) => nextDepartments.some((item) => item.id === current) ? current : nextDepartments[0]?.id ?? "");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Servizio reparti non disponibile.");
    } finally {
      setLoading(false);
    }
  }, [organizationId, accessToken]);

  useEffect(() => {
    void loadDepartments();
  }, [loadDepartments]);

  async function updateAssignment(action: "assign" | "revoke", departmentId: string, userSubject: string) {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/medora/departments", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken }, body: JSON.stringify({ organizationId, action, departmentId, userSubject }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Non è stato possibile aggiornare l'assegnazione.");
      setMessage(action === "assign" ? "Collaboratore assegnato al reparto." : "Assegnazione rimossa.");
      await loadDepartments();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Servizio reparti non disponibile."); }
    finally { setBusy(false); }
  }
  async function createDepartment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanCode = unitCode.trim();
    if (!cleanName || cleanName.length > 120 || cleanCode.length > 40) {
      setError("Controlla il nome e il codice del reparto.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/medora/departments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + accessToken,
        },
        body: JSON.stringify({ organizationId, action: "create", name: cleanName, unitCode: cleanCode }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Non è stato possibile creare il reparto.");
      setName("");
      setUnitCode("");
      setMessage("Reparto creato.");
      await loadDepartments();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Servizio reparti non disponibile.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="account-live-card account-live-secondary" aria-labelledby="medora-departments-title">
      <h2 id="medora-departments-title">Reparti e unità operative</h2>
      <p>Organizza lo spazio sanitario in reparti separati. Le autorizzazioni di accesso vengono verificate dal sistema per ogni operazione.</p>
      <form className="account-live-form" onSubmit={createDepartment}>
        <label>Nome del reparto
          <input value={name} onChange={(event) => setName(event.target.value)} required minLength={1} maxLength={120} placeholder="Nome del reparto" />
        </label>
        <label>Codice reparto (facoltativo)
          <input value={unitCode} onChange={(event) => setUnitCode(event.target.value)} maxLength={40} placeholder="Codice interno" />
        </label>
        <button className="account-live-primary" type="submit" disabled={busy || !name.trim()}>
          {busy ? "Creazione…" : "Crea reparto"}
        </button>
      </form>
      {error && <p className="account-live-error" role="alert">{error}</p>}
      {message && <p className="account-live-success" role="status">{message}</p>}
      <h3>Reparti attivi</h3>
      {loading ? <p>Caricamento reparti…</p> : departments.length === 0 ? (
        <p>Nessun reparto configurato.</p>
      ) : (
        <ul>
          {departments.map((department) => (
            <li key={department.id}>
              <strong>{department.name}</strong>
              {department.unit_code ? " · " + department.unit_code : ""}
            </li>
          ))}
        </ul>
      )}
      {!loading && departments.length > 0 && <>
        <h3>Assegna collaboratori</h3>
        {professionals.length === 0 ? <p>Non ci sono collaboratori attivi da assegnare. Invita prima i membri nell'Area personale.</p> : <div className="account-live-form">
          <label>Reparto<select value={selectedDepartment} onChange={(event) => setSelectedDepartment(event.target.value)}>{departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label>Collaboratore<select value={selectedProfessional} onChange={(event) => setSelectedProfessional(event.target.value)}><option value="">Seleziona un collaboratore</option>{professionals.map((item) => <option key={item.user_subject} value={item.user_subject}>{item.email} · {item.role}</option>)}</select></label>
          <button className="account-live-primary" type="button" disabled={busy || !selectedDepartment || !selectedProfessional || assignments.some((item) => item.department_id === selectedDepartment && item.user_subject === selectedProfessional)} onClick={() => void updateAssignment("assign", selectedDepartment, selectedProfessional)}>Assegna al reparto</button>
        </div>}
        <h3>Collaboratori assegnati</h3>
        {departments.map((department) => <div key={department.id}><h4>{department.name}</h4>{assignments.filter((item) => item.department_id === department.id).length === 0 ? <p>Nessun collaboratore assegnato.</p> : <ul>{assignments.filter((item) => item.department_id === department.id).map((item) => { const person = professionals.find((candidate) => candidate.user_subject === item.user_subject); return <li key={item.user_subject}><strong>{person?.email ?? "Collaboratore non più attivo"}</strong>{person ? " · " + person.role : ""} <button type="button" disabled={busy} onClick={() => void updateAssignment("revoke", department.id, item.user_subject)}>Rimuovi</button></li>; })}</ul>}</div>)}
      </>}
    </section>
  );
}
