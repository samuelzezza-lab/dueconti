"use client";

import { useCallback, useEffect, useState } from "react";

type Contact = { id: string; display_name: string; company: string | null; email: string | null; phone: string | null };
type Job = { id: string; contact_id: string | null; title: string; description: string | null; status: "planned" | "in_progress" | "waiting" | "completed" | "cancelled"; due_on: string | null; scheduled_starts_at: string | null; scheduled_ends_at: string | null; amount: number | null; currency: string };
type CalendarConnection = { id: string; provider: "google" | "microsoft"; professional_subject: string; external_account_label: string | null; status: string; last_synced_at: string | null; created_at: string };
type BusySlot = { id: string; professional_subject: string; starts_at: string; ends_at: string };
type QuoteSnapshot = { id: string; contact_id: string | null; sector: string; title: string; lines: Array<{ description: string; quantity: number; unitPrice: number; total: number }>; vat_rate: number; subtotal: number; vat: number; total: number; currency: string; status: "draft" | "sent" | "accepted" | "rejected" };
type Quote = QuoteSnapshot & { versions: Array<{ version_number: number; snapshot: QuoteSnapshot; created_at: string }> };
const quoteStatusLabels: Record<Quote["status"], string> = { draft: "Bozza", sent: "Inviato", accepted: "Accettato", rejected: "Rifiutato" };
const statusLabels: Record<Job["status"], string> = {
  planned: "Da iniziare", in_progress: "In corso", waiting: "In attesa", completed: "Completato", cancelled: "Annullato",
};

export default function ProfessionalCrm({ sector, organizationId, token, onClose, onOpenQuote, onCreateQuote }: {
  sector: string; organizationId: string | null; token: string; onClose: () => void; onOpenQuote: (quote: QuoteSnapshot) => void; onCreateQuote: () => void;
}) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [calendarConnections, setCalendarConnections] = useState<CalendarConnection[]>([]);
  const [busySlots, setBusySlots] = useState<BusySlot[]>([]);
  const [calendarBusy, setCalendarBusy] = useState(false);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [tab, setTab] = useState<"jobs" | "contacts" | "agenda" | "quotes">("jobs");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [contactForm, setContactForm] = useState({ displayName: "", company: "", email: "", phone: "" });
  const [jobForm, setJobForm] = useState({ title: "", description: "", contactId: "", dueOn: "", scheduledStart: "", scheduledEnd: "", connectionId: "", amount: "" });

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
      const quoteResponse = await fetch("/api/medora/professional-quotes?organizationId=" + encodeURIComponent(organizationId) + "&sector=" + encodeURIComponent(sector), {
        headers: { authorization: "Bearer " + token }, cache: "no-store",
      });
      const quoteResult = await quoteResponse.json().catch(() => null);
      if (!quoteResponse.ok) throw new Error(quoteResult?.error ?? "Archivio preventivi non disponibile.");
      setQuotes(quoteResult.quotes ?? []);
      const calendarResponse = await fetch("/api/medora/calendar/connections?organizationId=" + encodeURIComponent(organizationId), { headers: { authorization: "Bearer " + token }, cache: "no-store" });
      const calendarResult = await calendarResponse.json().catch(() => null);
      if (!calendarResponse.ok) throw new Error(calendarResult?.error ?? "Calendari esterni non disponibili.");
      setCalendarConnections(calendarResult.connections ?? []);
      setBusySlots(calendarResult.busySlots ?? []);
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
      if (Boolean(jobForm.scheduledStart) !== Boolean(jobForm.scheduledEnd)) throw new Error("Inserisci sia l'inizio sia la fine dell'appuntamento.");
      if (jobForm.connectionId && !jobForm.scheduledStart) throw new Error("Seleziona data e orario prima di sincronizzare il lavoro.");
      const response = await fetch(endpoint + "?organizationId=" + encodeURIComponent(organizationId ?? ""), {
        method: "POST", headers: requestHeaders,
        body: JSON.stringify({
          type: "job", sector, ...jobForm, amount: jobForm.amount || null,
          scheduledStartsAt: jobForm.scheduledStart ? new Date(jobForm.scheduledStart).toISOString() : null,
          scheduledEndsAt: jobForm.scheduledEnd ? new Date(jobForm.scheduledEnd).toISOString() : null,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error ?? "Salvataggio non riuscito.");
      let calendarNotice = "";
      if (jobForm.connectionId && result?.job?.id) {
        const calendarResponse = await fetch("/api/medora/professional-calendar/events?organizationId=" + encodeURIComponent(organizationId ?? ""), {
          method: "POST", headers: requestHeaders,
          body: JSON.stringify({ organizationId, jobId: result.job.id, connectionId: jobForm.connectionId, sector }),
        });
        const calendarResult = await calendarResponse.json().catch(() => null);
        if (!calendarResponse.ok) calendarNotice = " Lavoro salvato, ma sincronizzazione calendario non riuscita: " + (calendarResult?.error ?? "riprova dall'agenda.");
      }
      setJobForm({ title: "", description: "", contactId: "", dueOn: "", scheduledStart: "", scheduledEnd: "", connectionId: "", amount: "" });
      setNotice("Lavoro registrato." + calendarNotice); await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Salvataggio non riuscito."); }
    finally { setSaving(false); }
  }

  function exportCalendarFile(selectedJobs: Job[]) {
    const slash = String.fromCharCode(92);
    const escapeIcs = (value: string) => value.replaceAll(slash, slash + slash).replaceAll(",", slash + ",").replaceAll(";", slash + ";").replaceAll("\n", slash + "n");
    const stamp = (value: string) => new Date(value).toISOString().replaceAll("-", "").replaceAll(":", "").replace(".000", "");
    const crlf = String.fromCharCode(13, 10);
    const events = selectedJobs.filter(job => job.scheduled_starts_at && job.scheduled_ends_at).map(job => [
      "BEGIN:VEVENT",
      "UID:" + job.id + "@sanita360",
      "DTSTAMP:" + stamp(new Date().toISOString()),
      "DTSTART:" + stamp(job.scheduled_starts_at!),
      "DTEND:" + stamp(job.scheduled_ends_at!),
      "SUMMARY:" + escapeIcs(job.title),
      "DESCRIPTION:" + escapeIcs([contactName(job.contact_id), job.description ?? ""].filter(Boolean).join(" - ")),
      "END:VEVENT",
    ].join(crlf));
    if (!events.length) { setError("Non ci sono appuntamenti programmati da esportare."); return; }
    const content = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sanita360//Agenda professionale//IT", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR"].join(crlf);
    const url = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "agenda-professionale.ics";
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("File agenda .ics creato. Puoi importarlo in Apple Calendar e negli altri calendari compatibili.");
  }
  async function connectCalendar(provider: "google" | "microsoft") {
    setCalendarBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/medora/calendar/connect", { method: "POST", headers: requestHeaders, body: JSON.stringify({ organizationId, provider, source: "professional_crm" }) });
      const result = await response.json().catch(() => null);
      if (!response.ok || typeof result?.authorizationUrl !== "string") throw new Error(result?.error ?? "Collegamento calendario non disponibile.");
      window.location.assign(result.authorizationUrl);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossibile collegare il calendario.");
      setCalendarBusy(false);
    }
  }

  async function syncCalendar(connection: CalendarConnection) {
    setCalendarBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/medora/calendar/sync", { method: "POST", headers: requestHeaders, body: JSON.stringify({ organizationId, connectionId: connection.id }) });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error ?? "Sincronizzazione non riuscita.");
      setNotice("Disponibilità aggiornate: " + Number(result.busySlots ?? 0) + " fasce occupate.");
      await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Sincronizzazione non riuscita."); }
    finally { setCalendarBusy(false); }
  }

  async function disconnectCalendar(connection: CalendarConnection) {
    if (!window.confirm("Scollegare " + (connection.external_account_label ?? connection.provider) + "? Gli eventi già creati nel calendario esterno non verranno eliminati.")) return;
    setCalendarBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/medora/calendar/connections?organizationId=" + encodeURIComponent(organizationId ?? ""), { method: "DELETE", headers: requestHeaders, body: JSON.stringify({ organizationId, connectionId: connection.id }) });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error ?? "Disconnessione non riuscita.");
      setNotice("Calendario scollegato."); await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Disconnessione non riuscita."); }
    finally { setCalendarBusy(false); }
  }

  async function updateQuoteStatus(quote: Quote, status: Quote["status"]) {
    setError(""); setNotice("");
    try {
      const response = await fetch("/api/medora/professional-quotes?organizationId=" + encodeURIComponent(organizationId ?? ""), {
        method: "PATCH", headers: requestHeaders,
        body: JSON.stringify({ type: "status", id: quote.id, sector, status }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error ?? "Aggiornamento preventivo non riuscito.");
      setQuotes(current => current.map(item => item.id === quote.id ? { ...item, status } : item));
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Aggiornamento preventivo non riuscito."); }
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

  async function remove(type: "contact" | "job" | "quote", id: string) {
    if (!window.confirm(type === "contact" ? "Eliminare questo contatto? I lavori collegati resteranno senza contatto." : "Eliminare questo lavoro? L’eventuale evento già sincronizzato resterà nel calendario esterno: eliminalo anche lì se non serve più.")) return;
    setError(""); setNotice("");
    try {
      const query = new URLSearchParams({ organizationId: organizationId ?? "", sector, id });
      if (type !== "quote") query.set("type", type);
      const deleteEndpoint = type === "quote" ? "/api/medora/professional-quotes" : endpoint;
      const response = await fetch(deleteEndpoint + "?" + query.toString(), { method: "DELETE", headers: { authorization: "Bearer " + token } });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error ?? "Eliminazione non riuscita.");
      setNotice(type === "contact" ? "Contatto eliminato." : type === "job" ? "Lavoro eliminato." : "Preventivo eliminato.");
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
  const scheduledJobs = openJobs.filter(job => job.scheduled_starts_at && job.scheduled_ends_at).sort((a, b) => (a.scheduled_starts_at ?? "").localeCompare(b.scheduled_starts_at ?? ""));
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
          <button type="button" className={tab === "quotes" ? "active" : ""} onClick={() => setTab("quotes")}>Preventivi ({quotes.length})</button>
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
            <div className="work-crm-form-row"><label>Inizio appuntamento<input type="datetime-local" value={jobForm.scheduledStart} onChange={e => setJobForm(v => ({ ...v, scheduledStart: e.target.value }))} /></label><label>Fine appuntamento<input type="datetime-local" value={jobForm.scheduledEnd} onChange={e => setJobForm(v => ({ ...v, scheduledEnd: e.target.value }))} /></label></div>
            <label>Sincronizza con calendario<select value={jobForm.connectionId} onChange={e => setJobForm(v => ({ ...v, connectionId: e.target.value }))}><option value="">Solo agenda interna</option>{calendarConnections.filter(connection => connection.status === "connected").map(connection => <option key={connection.id} value={connection.id}>{connection.provider === "google" ? "Google Calendar" : "Microsoft Outlook"} · {connection.external_account_label ?? "Account collegato"}</option>)}</select></label>
            <button type="submit" disabled={saving}>{saving ? "Salvataggio…" : "＋ Registra lavoro"}</button>
          </form>
          <div className="work-crm-list">
            <h3>Storico lavori</h3>
            {jobs.length === 0 ? <p className="work-crm-empty">Ancora nessun lavoro registrato. Aggiungi il primo qui sopra.</p> : jobs.map(job => <article className="work-crm-item" key={job.id}>
              <div className="work-crm-item-top"><div><b>{job.title}</b><small>{contactName(job.contact_id)}{job.due_on ? " · Scadenza " + new Date(job.due_on + "T12:00:00").toLocaleDateString("it-IT") : ""}{job.scheduled_starts_at ? " · Appuntamento " + new Date(job.scheduled_starts_at).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" }) : ""}</small></div><button type="button" className="work-crm-delete" onClick={() => void remove("job", job.id)}>Elimina</button></div>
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
              <div className="work-crm-item-top"><div><b>{contact.display_name}</b><small>{contact.company ?? "Cliente"}{contact.email ? " · " + contact.email : ""}{contact.phone ? " · " + contact.phone : ""}</small></div><div className="work-crm-contact-actions"><button type="button" onClick={() => setSelectedContactId(selectedContactId === contact.id ? null : contact.id)}>{selectedContactId === contact.id ? "Chiudi scheda" : "Apri scheda →"}</button><button type="button" className="work-crm-delete" onClick={() => void remove("contact", contact.id)}>Elimina</button></div></div>
            </article>)}
          </div>
          {selectedContactId && contacts.some(contact => contact.id === selectedContactId) && (() => {
            const selected = contacts.find(contact => contact.id === selectedContactId)!;
            const linkedJobs = jobs.filter(job => job.contact_id === selected.id).sort((a, b) => (b.scheduled_starts_at ?? b.due_on ?? "").localeCompare(a.scheduled_starts_at ?? a.due_on ?? ""));
            const linkedQuotes = quotes.filter(quote => quote.contact_id === selected.id).sort((a, b) => b.title.localeCompare(a.title));
            return <section className="work-crm-contact-detail" aria-label={"Scheda cliente " + selected.display_name}>
              <div className="work-crm-contact-detail-head"><div><span className="work-eyebrow">SCHEDA CLIENTE</span><h3>{selected.display_name}</h3><p>{selected.company ?? "Cliente"}{selected.email ? " · " + selected.email : ""}{selected.phone ? " · " + selected.phone : ""}</p></div><button type="button" onClick={() => setSelectedContactId(null)}>Chiudi ×</button></div>
              <div className="work-crm-contact-overview"><div><b>{linkedJobs.length}</b><span>Lavori</span></div><div><b>{linkedQuotes.length}</b><span>Preventivi</span></div><div><b>{linkedJobs.filter(job => job.scheduled_starts_at).length}</b><span>Appuntamenti</span></div></div>
              <div className="work-crm-contact-columns">
                <div className="work-crm-list"><h4>Lavori e appuntamenti</h4>
                  {linkedJobs.length === 0 ? <p className="work-crm-empty">Nessun lavoro collegato a questo cliente.</p> : linkedJobs.map(job => <article className="work-crm-item" key={job.id}><div className="work-crm-item-top"><div><b>{job.title}</b><small>{statusLabels[job.status]}{job.due_on ? " · Scadenza " + new Date(job.due_on + "T12:00:00").toLocaleDateString("it-IT") : ""}{job.scheduled_starts_at ? " · " + new Date(job.scheduled_starts_at).toLocaleString("it-IT", { dateStyle: "medium", timeStyle: "short" }) : ""}</small></div>{job.amount !== null && <b>{Number(job.amount).toLocaleString("it-IT", { style: "currency", currency: job.currency })}</b>}</div>{job.description && <p>{job.description}</p>}</article>)}
                </div>
                <div className="work-crm-list"><h4>Preventivi</h4>
                  {linkedQuotes.length === 0 ? <p className="work-crm-empty">Nessun preventivo collegato a questo cliente.</p> : linkedQuotes.map(quote => <article className="work-crm-item" key={quote.id}><div className="work-crm-item-top"><div><b>{quote.title}</b><small>{quoteStatusLabels[quote.status]} · {quote.versions.length} versioni</small></div><b>{Number(quote.total).toLocaleString("it-IT", { style: "currency", currency: quote.currency })}</b></div><div className="work-crm-quote-actions"><button type="button" onClick={() => onOpenQuote(quote)}>Apri preventivo →</button></div>{quote.versions.length > 1 && <details className="work-crm-version-history"><summary>Storico versioni ({quote.versions.length})</summary><div>{quote.versions.map(version => <button type="button" key={version.version_number} onClick={() => onOpenQuote(version.snapshot)}><span>Versione {version.version_number} · {new Date(version.created_at).toLocaleString("it-IT")}</span><b>{Number(version.snapshot.total).toLocaleString("it-IT", { style: "currency", currency: version.snapshot.currency })}</b></button>)}</div></details>}</article>)}
                </div>
              </div>
            </section>;
          })()}
        </> : tab === "quotes" ? <>
          <div className="work-crm-list">
            <div className="work-crm-list-heading"><h3>Archivio preventivi</h3><button type="button" onClick={onCreateQuote}>＋ Nuovo preventivo</button></div>
            {quotes.length === 0 ? <p className="work-crm-empty">Non hai ancora salvato preventivi. Apri lo strumento Preventivi per crearne uno e collegarlo a un cliente.</p> : quotes.map(quote => <article className="work-crm-item" key={quote.id}>
              <div className="work-crm-item-top"><div><b>{quote.title}</b><small>{contactName(quote.contact_id)}</small></div><b>{Number(quote.total).toLocaleString("it-IT", { style: "currency", currency: quote.currency })}</b></div>
              <div className="work-crm-quote-lines">{quote.lines.map((line, index) => <div key={index}><span>{line.description} · {line.quantity} × {Number(line.unitPrice).toLocaleString("it-IT", { style: "currency", currency: quote.currency })}</span><b>{Number(line.total).toLocaleString("it-IT", { style: "currency", currency: quote.currency })}</b></div>)}</div>
              <div className="work-crm-item-bottom"><select aria-label={"Stato di " + quote.title} value={quote.status} onChange={e => void updateQuoteStatus(quote, e.target.value as Quote["status"])}>{Object.entries(quoteStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><span className="work-crm-quote-totals">Imponibile {Number(quote.subtotal).toLocaleString("it-IT", { style: "currency", currency: quote.currency })} · IVA {Number(quote.vat).toLocaleString("it-IT", { style: "currency", currency: quote.currency })}</span></div>
              <div className="work-crm-quote-actions"><button type="button" onClick={() => onOpenQuote(quote)}>Apri e modifica →</button><button type="button" className="work-crm-delete" onClick={() => void remove("quote", quote.id)}>Elimina</button></div>
              {quote.versions.length > 1 && <details className="work-crm-version-history"><summary>Storico versioni ({quote.versions.length})</summary><div>{quote.versions.map(version => <button type="button" key={version.version_number} onClick={() => onOpenQuote(version.snapshot)}><span>Versione {version.version_number} · {new Date(version.created_at).toLocaleString("it-IT")}</span><b>{Number(version.snapshot.total).toLocaleString("it-IT", { style: "currency", currency: version.snapshot.currency })}</b></button>)}</div></details>}
            </article>)}
            <p className="work-crm-agenda-note">Lo stato è gestito manualmente: il gestionale non invia preventivi al cliente.</p>
          </div>
        </> : <>
          <div className="work-crm-calendar-connect">
            <div className="work-crm-list-heading"><h3>Calendari esterni</h3><span>Google e Outlook</span></div>
            <div className="work-crm-calendar-buttons">
              <button type="button" disabled={calendarBusy} onClick={() => void connectCalendar("google")}>＋ Collega Google Calendar</button>
              <button type="button" disabled={calendarBusy} onClick={() => void connectCalendar("microsoft")}>＋ Collega Outlook</button>
            </div>
            {calendarConnections.length === 0 ? <p className="work-crm-empty">Nessun calendario collegato. Collega il tuo account per creare eventi e controllare le disponibilità.</p> : calendarConnections.map(connection => <div className="work-crm-calendar-item" key={connection.id}>
              <div><b>{connection.provider === "google" ? "Google Calendar" : "Microsoft Outlook"}</b><small>{connection.external_account_label ?? "Account collegato"} · {connection.status === "connected" ? "Collegato" : "Richiede nuovo accesso"}{connection.last_synced_at ? " · Ultima sincronizzazione " + new Date(connection.last_synced_at).toLocaleString("it-IT") : ""}</small></div>
              <div><button type="button" disabled={calendarBusy || connection.status !== "connected"} onClick={() => void syncCalendar(connection)}>Aggiorna disponibilità</button><button type="button" className="work-crm-delete" disabled={calendarBusy} onClick={() => void disconnectCalendar(connection)}>Scollega</button></div>
            </div>)}
            <p className="work-crm-agenda-note">Gli appuntamenti creati con un calendario selezionato vengono aggiunti anche all'account esterno. Le disponibilità importate coprono i prossimi 60 giorni.</p>
            {busySlots.length > 0 && <p className="work-crm-calendar-busy">{busySlots.length} fasce occupate importate nei prossimi 60 giorni.</p>}
          </div>
          <div className="work-crm-agenda-summary">
            <div><b>{overdueJobs.length}</b><span>Da recuperare</span></div>
            <div><b>{dueTodayJobs.length}</b><span>Da fare oggi</span></div>
            <div><b>{upcomingJobs.length}</b><span>Entro 7 giorni</span></div>
          </div>
          <div className="work-crm-list">
            <div className="work-crm-list-heading"><h3>Appuntamenti programmati ({scheduledJobs.length})</h3><button type="button" onClick={() => exportCalendarFile(scheduledJobs)}>Esporta agenda .ics</button></div>
            {scheduledJobs.length === 0 ? <p className="work-crm-empty">Non ci sono appuntamenti con orario impostato.</p> : scheduledJobs.map(job => <article className="work-crm-item" key={"scheduled-" + job.id}>
              <div className="work-crm-item-top"><div><b>{job.title}</b><small>{contactName(job.contact_id)} · {new Date(job.scheduled_starts_at!).toLocaleString("it-IT", { dateStyle: "medium", timeStyle: "short" })} – {new Date(job.scheduled_ends_at!).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}</small></div><button type="button" onClick={() => exportCalendarFile([job])}>Esporta .ics</button></div>
            </article>)}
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
