"use client";

import { useCallback, useEffect, useState } from "react";

type Contact = { id: string; display_name: string; company: string | null; email: string | null; phone: string | null };
type Job = { id: string; contact_id: string | null; title: string; description: string | null; status: "planned" | "in_progress" | "waiting" | "completed" | "cancelled"; due_on: string | null; amount: number | null; currency: string };
const statusLabels: Record<Job["status"], string> = {
  planned: "Da iniziare", in_progress: "In corso", waiting: "In attesa", completed: "Completato", cancelled: "Annullato",
};

export default function ProfessionalCrm({ sector, organizationId, token, onClose }: {
  sector: string; organizationId: string | null; token: string; onClose: () => void;
}) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [tab, setTab] = useState<"jobs" | "contacts" | "agenda">("jobs");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [contactForm, setContactForm] = useState({ displayName: "", company: "", email: "", phone: "" });
  const [jobForm, setJobForm] = useState({ title: "", description: "", contactId: "", dueOn: "", amount: "" });

  const endpoint = "/api/medora/professional-crm";
  const requestHeaders = { authorization: "Bearer " + token, "content-type": "application/json" };

  const load = useCallback(async () => {
    if (!organizationId || !token) { setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const response = await fetch(endpoint + "?organizationId=" + encodeURIComponent(organizationId) + "&sector=" + encodeURIComponent(sector), {
        headers: { authorization: "Bearer " + token }, cache: "no-store",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error ?? "Gestionale non disponibile.");
      setContacts(result.contacts ?? []); setJobs(result.jobs ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossibile caricare il gestionale.");
    } finally { setLoading(false); }
  }, [organizationId, token, sector]);

  useEffect(() => { void load(); }, [load]);

  async function submitContact(event: React.FormEvent) {
    event.preventDefault();
    if (!contactForm.displayName.trim()) { setError("Inserisci il nome del contatto."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch(endpoint + "?organizationId=" + encodeURIComponent(organizationId ?? ""), {
        method: "POST", headers: requestHeaders,
        body: JSON.stringify({ type: "contact", sector, ...contactForm }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error ?? "Salvataggio non riuscito.");
      setContactForm({ displayName: "", company: "", email: "", phone: "" });
      setNotice("Contatto salvato."); await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Salvataggio non riuscito."); }
    finally { setSaving(false); }
  }

  async function submitJob(event: React.FormEvent) {
    event.preventDefault();
    if (!jobForm.title.trim()) { setError("Inserisci il titolo del lavoro."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch(endpoint + "?organizationId=" + encodeURIComponent(organizationId ?? ""), {
        method: "POST", headers: requestHeaders,
        body: JSON.stringify({ type: "job", sector, ...jobForm, amount: jobForm.amount || null }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error ?? "Salvataggio non riuscito.");
      setJobForm({ title: "", description: "", contactId: "", dueOn: "", amount: "" });
      setNotice("Lavoro registrato."); await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Salvataggio non riuscito."); }
    finally { setSaving(false); }
  }

  async function updateStatus(job: Job, status: Job["status"]) {
    setError(""); setNotice("");
    try {
      const response = await fetch(endpoint + "?organizationId=" + encodeURIComponent(organizationId ?? ""), {
        method: "PATCH", headers: requestHeaders, body: JSON.stringify({ type: "job", id: job.id, sector, status }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error ?? "Aggiornamento non riuscito.");
      setJobs(current => current.map(item => item.id === job.id ? { ...item, status } : item));
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Aggiornamento non riuscito."); }
  }

  async function remove(type: "contact" | "job", id: string) {
    if (!window.confirm(type === "contact" ? "Eliminare questo contatto? I lavori collegati resteranno senza contatto." : "Eliminare questo lavoro?")) return;
    setError(""); setNotice("");
    try {
      const query = new URLSearchParams({ organizationId: organizationId ?? "", sector, type, id });
      const response = await fetch(endpoint + "?" + query.toString(), { method: "DELETE", headers: { authorization: "Bearer " + token } });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error ?? "Eliminazione non riuscita.");
      setNotice(type === "contact" ? "Contatto eliminato." : "Lavoro eliminato.");
      await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Eliminazione non riuscita."); }
  }

  const contactName = (id: string | null) => contacts.find(contact => contact.id === id)?.display_name ?? "Senza contatto";
  const dateKey = (date: Date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  const todayKey = dateKey(new Date());
  const weekDate = new Date(); weekDate.setDate(weekDate.getDate() + 7);
  const weekKey = dateKey(weekDate);
  const openJobs = jobs.filter(job => job.status !== "completed" && job.status !== "cancelled");
  const overdueJobs = openJobs.filter(job => job.due_on && job.due_on < todayKey);
  const dueTodayJobs = openJobs.filter(job => job.due_on === todayKey);
  const upcomingJobs = openJobs.filter(job => job.due_on && job.due_on >= todayKey && job.due_on <= weekKey)
    .sort((a, b) => (a.due_on ?? "").localeCompare(b.due_on ?? ""));
  const dueJobs = openJobs.filter(job => job.due_on).sort((a, b) => (a.due_on ?? "").localeCompare(b.due_on ?? ""));
  const dueLabel = (date: string) => date < todayKey ? "Scaduto" : date === todayKey ? "Oggi" : "In programma";

  return (
    <section className="work-crm-panel" aria-label="Gestionale clienti e lavori">
      <header className="work-crm-header">
        <div><span className="work-eyebrow">GESTIONALE OPERATIVO</span><h2>Clienti e lavori</h2><p>Contatti, attività e stato dei lavori in un unico spazio dello studio.</p></div>
        <button type="button" onClick={onClose}>Chiudi ×</button>
      </header>
      {!organizationId || !token ? <p className="work-crm-empty">Accedi e seleziona uno studio per usare il gestionale.</p> : <>
        <div className="work-crm-stats">
          <div><b>{contacts.length}</b><span>Contatti</span></div>
          <div><b>{openJobs.length}</b><span>Lavori aperti</span></div>
          <div><b>{overdueJobs.length}</b><span>Scaduti</span></div>
          <div><b>{jobs.filter(job => job.status === "completed").length}</b><span>Completati</span></div>
        </div>
        <nav className="work-crm-tabs" aria-label="Sezioni gestionale">
          <button type="button" className={tab === "jobs" ? "active" : ""} onClick={() => setTab("jobs")}>Lavori ({jobs.length})</button>
          <button type="button" className={tab === "contacts" ? "active" : ""} onClick={() => setTab("contacts")}>Contatti ({contacts.length})</button>
          <button type="button" className={tab === "agenda" ? "active" : ""} onClick={() => setTab("agenda")}>Scadenze ({dueJobs.length})</button>
        </nav>
        {error && <p className="work-crm-error" role="alert">{error}</p>}
        {notice && <p className="work-crm-notice" role="status">{notice}</p>}
        {loading ? <p className="work-crm-empty">Caricamento gestionale…</p> : tab === "jobs" ? <>
          <form className="work-crm-form" onSubmit={submitJob}>
            <h3>Registra un lavoro</h3>
            <label>Titolo<input value={jobForm.title} maxLength={180} onChange={e => setJobForm(v => ({ ...v, title: e.target.value }))} placeholder="Es. Manutenzione impianto cliente" required /></label>
            <label>Contatto<select value={jobForm.contactId} onChange={e => setJobForm(v => ({ ...v, contactId: e.target.value }))}><option value="">Nessun contatto collegato</option>{contacts.map(c => <option key={c.id} value={c.id}>{c.display_name}</option>)}</select></label>
            <label>Descrizione<textarea rows={2} maxLength={4000} value={jobForm.description} onChange={e => setJobForm(v => ({ ...v, description: e.target.value }))} placeholder="Dettagli operativi non riservati…" /></label>
            <div className="work-crm-form-row"><label>Scadenza<input type="date" value={jobForm.dueOn} onChange={e => setJobForm(v => ({ ...v, dueOn: e.target.value }))} /></label><label>Importo previsto (€)<input type="number" min="0" max="9999999999" step="0.01" value={jobForm.amount} onChange={e => setJobForm(v => ({ ...v, amount: e.target.value }))} placeholder="Facoltativo" /></label></div>
            <button type="submit" disabled={saving}>{saving ? "Salvataggio…" : "＋ Registra lavoro"}</button>
          </form>
          <div className="work-crm-list">
            <h3>Storico lavori</h3>
            {jobs.length === 0 ? <p className="work-crm-empty">Ancora nessun lavoro registrato. Aggiungi il primo qui sopra.</p> : jobs.map(job => <article className="work-crm-item" key={job.id}>
              <div className="work-crm-item-top"><div><b>{job.title}</b><small>{contactName(job.contact_id)}{job.due_on ? " · Scadenza " + new Date(job.due_on + "T12:00:00").toLocaleDateString("it-IT") : ""}</small></div><button type="button" className="work-crm-delete" onClick={() => void remove("job", job.id)}>Elimina</button></div>
              {job.description && <p>{job.description}</p>}
              <div className="work-crm-item-bottom"><select aria-label={"Stato di " + job.title} value={job.status} onChange={e => void updateStatus(job, e.target.value as Job["status"])}>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>{job.amount !== null && <b>{Number(job.amount).toLocaleString("it-IT", { style: "currency", currency: job.currency })}</b>}</div>
            </article>)}
          </div>
        </> : tab === "contacts" ? <>
          <form className="work-crm-form" onSubmit={submitContact}>
            <h3>Aggiungi un contatto</h3>
            <label>Nome / referente<input value={contactForm.displayName} maxLength={160} onChange={e => setContactForm(v => ({ ...v, displayName: e.target.value }))} placeholder="Nome del cliente o referente" required /></label>
            <label>Azienda<input value={contactForm.company} maxLength={160} onChange={e => setContactForm(v => ({ ...v, company: e.target.value }))} placeholder="Ragione sociale (facoltativa)" /></label>
            <div className="work-crm-form-row"><label>Email<input type="email" maxLength={254} value={contactForm.email} onChange={e => setContactForm(v => ({ ...v, email: e.target.value }))} placeholder="email@azienda.it" /></label><label>Telefono<input type="tel" maxLength={40} value={contactForm.phone} onChange={e => setContactForm(v => ({ ...v, phone: e.target.value }))} placeholder="Numero di telefono" /></label></div>
            <button type="submit" disabled={saving}>{saving ? "Salvataggio…" : "＋ Salva contatto"}</button>
          </form>
          <div className="work-crm-list"><h3>Rubrica clienti</h3>
            {contacts.length === 0 ? <p className="work-crm-empty">Ancora nessun contatto. Aggiungi il primo qui sopra.</p> : contacts.map(contact => <article className="work-crm-item" key={contact.id}>
              <div className="work-crm-item-top"><div><b>{contact.display_name}</b><small>{contact.company ?? "Cliente"}{contact.email ? " · " + contact.email : ""}{contact.phone ? " · " + contact.phone : ""}</small></div><button type="button" className="work-crm-delete" onClick={() => void remove("contact", contact.id)}>Elimina</button></div>
            </article>)}
          </div>
        </> : <>
          <div className="work-crm-agenda-summary">
            <div><b>{overdueJobs.length}</b><span>Da recuperare</span></div>
            <div><b>{dueTodayJobs.length}</b><span>Da fare oggi</span></div>
            <div><b>{upcomingJobs.length}</b><span>Entro 7 giorni</span></div>
          </div>
          <div className="work-crm-list">
            <h3>Scadenze e promemoria</h3>
            {dueJobs.length === 0 ? <p className="work-crm-empty">Non ci sono scadenze registrate. Aggiungi una data a un lavoro per vederla qui.</p> : dueJobs.map(job => <article className="work-crm-item" key={job.id}>
              <div className="work-crm-item-top"><div><b>{job.title}</b><small>{contactName(job.contact_id)} · {new Date((job.due_on ?? "") + "T12:00:00").toLocaleDateString("it-IT")}</small></div><span className={"work-crm-due " + (job.due_on && job.due_on < todayKey ? "overdue" : job.due_on === todayKey ? "today" : "upcoming")}>{dueLabel(job.due_on ?? "")}</span></div>
              <div className="work-crm-item-bottom"><select aria-label={"Stato di " + job.title} value={job.status} onChange={e => void updateStatus(job, e.target.value as Job["status"])}>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>{job.amount !== null && <b>{Number(job.amount).toLocaleString("it-IT", { style: "currency", currency: job.currency })}</b>}</div>
            </article>)}
          </div>
          <p className="work-crm-agenda-note">I promemoria sono mostrati in questa schermata quando apri il gestionale. Non vengono ancora inviati via email o notifiche push.</p>
        </>}
        <p className="work-crm-privacy">Gestionale disponibile per i settori non sanitari. Inserisci solo dati necessari al rapporto professionale: non archiviare dati sanitari, credenziali o informazioni riservate non necessarie.</p>
      </>}
    </section>
  );
}
