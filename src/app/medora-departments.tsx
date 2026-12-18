"use client";

import { useCallback, useEffect, useState } from "react";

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
      const result = await response.json() as { departments?: Department[]; error?: string };
      if (!response.ok) throw new Error(result.error || "Non è stato possibile caricare i reparti.");
      setDepartments(Array.isArray(result.departments) ? result.departments : []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Servizio reparti non disponibile.");
    } finally {
      setLoading(false);
    }
  }, [organizationId, accessToken]);

  useEffect(() => {
    void loadDepartments();
  }, [loadDepartments]);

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
    </section>
  );
}
