"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { medoraSupabase } from "@/lib/medora-client";

type Appointment = {
  id: string;
  appointment_type: "Visita" | "Controllo" | "Terapia" | "Altro";
  starts_at: string;
  ends_at: string;
  status: "scheduled" | "confirmed" | "cancelled" | "completed" | "no_show";
  assigned_to: string | null;
  created_by: string;
};

type View = "day" | "week";
type Professional = { user_subject: string; email: string; role: string };
type CalendarConnection = { id: string; provider: "google" | "microsoft" | "giponext" | "alfadocs"; professional_subject: string; external_account_label: string | null; status: string; last_synced_at: string | null };
type ExternalBusySlot = { id: string; professional_subject: string; starts_at: string; ends_at: string };
function roleName(role: string) {
  return role === "owner" ? "Proprietario" : role === "admin" ? "Amministratore" : role === "professional" ? "Professionista" : role === "assistant" ? "Assistente" : "Sola lettura";
}

function localDate(date = new Date()) {
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}
function dateFromKey(value: string) {
  return new Date(value + "T12:00:00");
}
function mondayOf(value: string) {
  const date = dateFromKey(value);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date;
}
function startOfLocalDay(value: string) {
  return new Date(value + "T00:00:00").toISOString();
}
function endOfLocalDay(value: string) {
  const date = new Date(value + "T00:00:00");
  date.setDate(date.getDate() + 1);
  return date.toISOString();
}
function readableDate(value: string, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("it-IT", options ?? { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(dateFromKey(value));
}
function readableTime(value: string) {
  return new Intl.DateTimeFormat("it-IT", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}
function readableStatus(value: Appointment["status"]) {
  if (value === "cancelled") return "Annullato";
  if (value === "completed") return "Completato";
  if (value === "no_show") return "Assente";
  if (value === "confirmed") return "Confermato";
  return "Programmato";
}
function friendlyError(message: string) {
  if (/calendario esterno/i.test(message)) return "Questa fascia è occupata nel calendario esterno collegato. Aggiorna le disponibilità o scegli un altro orario.";
  if (/Fascia oraria già occupata/i.test(message)) return "A quest'ora c'è già un appuntamento per questo professionista. Scegli un altro orario.";
  if (/orario futuro|Dati appuntamento non validi/i.test(message)) return "Scegli una data e un orario futuri e una durata valida.";
  if (/permessi|Studio non accessibile/i.test(message)) return "Non hai i permessi per modificare l'agenda di questo studio.";
  if (/JWT|auth|accesso/i.test(message)) return "La sessione è scaduta. Accedi di nuovo dall'Area personale.";
  return "Non è stato possibile completare l'operazione. Riprova.";
}

export default function MedoraAgenda({
  organizationId,
  onBack,
  onOpenAccount,
  onOrganizationSelected,
}: {
  organizationId: string | null;
  onBack: () => void;
  onOpenAccount: () => void;
  onOrganizationSelected: (organizationId: string | null) => void;
}) {
  const today = localDate();
  const [activeOrganizationId, setActiveOrganizationId] = useState(organizationId);
  const [selectedDate, setSelectedDate] = useState(today);
  const [view, setView] = useState<View>("week");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [currentUserSubject, setCurrentUserSubject] = useState("");
  const [selectedAgenda, setSelectedAgenda] = useState("all");
  const [selectedAssignee, setSelectedAssignee] = useState("");
  const [appointmentType, setAppointmentType] = useState<Appointment["appointment_type"]>("Visita");
  const [editingAppointmentId, setEditingAppointmentId] = useState<string | null>(null);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("09:00");
  const [duration, setDuration] = useState("30");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [calendarConnections, setCalendarConnections] = useState<CalendarConnection[]>([]);
  const [externalBusySlots, setExternalBusySlots] = useState<ExternalBusySlot[]>([]);
  const [calendarBusy, setCalendarBusy] = useState(false);
  const [calendarError, setCalendarError] = useState("");

  useEffect(() => {
    setActiveOrganizationId(organizationId);
  }, [organizationId]);

  useEffect(() => {
    const url = new URL(window.location.href);
    const result = url.searchParams.get("calendar");
    if (result === "connected") setNotice("Account calendario collegato. Premi Aggiorna per importare le fasce occupate.");
    if (result === "error") setCalendarError("Il collegamento non è riuscito. Verifica le autorizzazioni e riprova.");
    if (result) {
      url.searchParams.delete("calendar");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadProfessionals() {
      if (!activeOrganizationId) { setProfessionals([]); return; }
      const [{ data: userData }, { data, error: rosterError }] = await Promise.all([
        medoraSupabase.auth.getUser(),
        medoraSupabase.schema("medora").rpc("list_my_studio_professionals", { p_organization_id: activeOrganizationId }),
      ]);
      if (!active) return;
      if (userData.user?.id) setCurrentUserSubject(userData.user.id);
      if (rosterError) { setError(friendlyError(rosterError.message)); return; }
      const roster = (data ?? []) as Professional[];
      setProfessionals(roster);
      const own = userData.user?.id ?? "";
      setSelectedAssignee(own);
      const me = roster.find((item) => item.user_subject === own);
      setSelectedAgenda(me?.role === "professional" ? own : "all");
    }
    void loadProfessionals();
    return () => { active = false; };
  }, [activeOrganizationId]);


  const loadCalendarConnections = useCallback(async () => {
    if (!activeOrganizationId) { setCalendarConnections([]); setExternalBusySlots([]); return; }
    const { data } = await medoraSupabase.auth.getSession();
    const accessToken = data.session?.access_token;
    if (!accessToken) return;
    const response = await fetch("/api/medora/calendar/connections?organizationId=" + encodeURIComponent(activeOrganizationId), {
      headers: { Authorization: "Bearer " + accessToken }, cache: "no-store",
    });
    if (!response.ok) return;
    const payload = await response.json() as { connections?: CalendarConnection[]; busySlots?: ExternalBusySlot[] };
    setCalendarConnections(payload.connections ?? []);
    setExternalBusySlots(payload.busySlots ?? []);
  }, [activeOrganizationId]);

  useEffect(() => { void loadCalendarConnections(); }, [loadCalendarConnections]);

  async function connectExternalCalendar(provider: "google" | "microsoft") {
    if (!activeOrganizationId || calendarBusy) return;
    setCalendarBusy(true);
    setCalendarError("");
    try {
      const { data } = await medoraSupabase.auth.getSession();
      const accessToken = data.session?.access_token;
      if (!accessToken || !currentUserSubject) throw new Error("Accedi con il tuo profilo professionale prima di collegare il calendario.");
      const response = await fetch("/api/medora/calendar/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken },
        body: JSON.stringify({ provider, organizationId: activeOrganizationId }),
      });
      const payload = await response.json() as { authorizationUrl?: string; error?: string };
      if (!response.ok || !payload.authorizationUrl) throw new Error(payload.error ?? "Collegamento non disponibile.");
      window.location.assign(payload.authorizationUrl);
    } catch (reason) {
      setCalendarError(reason instanceof Error ? reason.message : "Non è stato possibile collegare il calendario.");
      setCalendarBusy(false);
    }
  }


  async function syncExternalCalendar(connectionId: string) {
    if (!activeOrganizationId || calendarBusy) return;
    setCalendarBusy(true);
    setCalendarError("");
    try {
      const { data } = await medoraSupabase.auth.getSession();
      const accessToken = data.session?.access_token;
      if (!accessToken) throw new Error("Sessione scaduta. Accedi di nuovo.");
      const response = await fetch("/api/medora/calendar/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken },
        body: JSON.stringify({ organizationId: activeOrganizationId, connectionId }),
      });
      const availability = await response.json() as { error?: string; busySlots?: number };
      if (!response.ok) throw new Error(availability.error ?? "Aggiornamento disponibilità non riuscito.");
      const eventResponse = await fetch("/api/medora/calendar/events/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken },
        body: JSON.stringify({ organizationId: activeOrganizationId, connectionId }),
      });
      const events = await eventResponse.json() as { error?: string; created?: number; updated?: number; deleted?: number; failed?: number; errors?: string[] };
      const refreshResponse = await fetch("/api/medora/calendar/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken },
        body: JSON.stringify({ organizationId: activeOrganizationId, connectionId }),
      });
      const refreshedAvailability = await refreshResponse.json() as { error?: string; busySlots?: number };
      if (!refreshResponse.ok) throw new Error(refreshedAvailability.error ?? "Appuntamenti aggiornati, ma non è stato possibile rinfrescare le disponibilità.");
      if (!eventResponse.ok && eventResponse.status !== 207) throw new Error(events.error ?? "Disponibilità aggiornate, ma invio appuntamenti non riuscito.");
      if (events.failed) throw new Error("Disponibilità aggiornate. " + (events.errors?.[0] ?? ("Alcuni appuntamenti non sono stati sincronizzati (" + events.failed + ").")));
      setNotice("Agenda sincronizzata: " + (events.created ?? 0) + " nuovi, " + (events.updated ?? 0) + " aggiornati, " + (events.deleted ?? 0) + " rimossi. " + (refreshedAvailability.busySlots ?? 0) + " fasce esterne occupate.");
      await loadCalendarConnections();
    } catch (reason) {
      setCalendarError(reason instanceof Error ? reason.message : "Non è stato possibile aggiornare le disponibilità.");
    } finally { setCalendarBusy(false); }
  }

  async function disconnectExternalCalendar(connectionId: string) {
    if (!activeOrganizationId || calendarBusy) return;
    setCalendarBusy(true);
    setCalendarError("");
    try {
      const { data } = await medoraSupabase.auth.getSession();
      const accessToken = data.session?.access_token;
      if (!accessToken) throw new Error("Sessione scaduta. Accedi di nuovo.");
      const response = await fetch("/api/medora/calendar/connections", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken },
        body: JSON.stringify({ organizationId: activeOrganizationId, connectionId }),
      });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Non è stato possibile scollegare il calendario.");
      await loadCalendarConnections();
    } catch (reason) {
      setCalendarError(reason instanceof Error ? reason.message : "Non è stato possibile scollegare il calendario.");
    } finally { setCalendarBusy(false); }
  }

  const weekDays = useMemo(() => {
    const monday = mondayOf(selectedDate);
    return Array.from({ length: 7 }, (_, index) => {
      const current = new Date(monday);
      current.setDate(monday.getDate() + index);
      return localDate(current);
    });
  }, [selectedDate]);

  const range = useMemo(() => {
    const first = view === "day" ? selectedDate : weekDays[0];
    const last = view === "day" ? selectedDate : weekDays[6];
    return { from: startOfLocalDay(first), to: endOfLocalDay(last) };
  }, [selectedDate, view, weekDays]);

  const loadAppointments = useCallback(async () => {
    if (!activeOrganizationId) {
      setAppointments([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { data, error: loadError } = await medoraSupabase.schema("medora").rpc("list_my_appointments", {
        p_organization_id: activeOrganizationId,
        p_from: range.from,
        p_to: range.to,
      });
      if (loadError) throw loadError;
      setAppointments((data ?? []) as Appointment[]);
    } catch (reason) {
      setAppointments([]);
      setError(friendlyError(reason instanceof Error ? reason.message : ""));
    } finally {
      setLoading(false);
    }
  }, [activeOrganizationId, range.from, range.to]);

  useEffect(() => {
    void loadAppointments();
  }, [loadAppointments]);

  useEffect(() => {
    let active = true;
    async function discoverStudio() {
      if (activeOrganizationId) return;
      const { data: sessionData } = await medoraSupabase.auth.getSession();
      if (!sessionData.session) return;
      const { data, error: studioError } = await medoraSupabase.schema("medora").rpc("list_my_studios");
      if (!active || studioError) return;
      const studios = data as Array<{ organization_id: string }> | null;
      if (studios?.[0]?.organization_id) {
        setActiveOrganizationId(studios[0].organization_id);
        onOrganizationSelected(studios[0].organization_id);
      }
    }
    void discoverStudio();
    return () => { active = false; };
  }, [activeOrganizationId, onOrganizationSelected]);

  async function addAppointment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeOrganizationId) {
      setError("Prima accedi e crea lo spazio del tuo studio nell'Area personale.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const starts = new Date(date + "T" + time + ":00");
      const ends = new Date(starts.getTime() + Number(duration) * 60_000);
      if (!Number.isFinite(starts.getTime()) || !Number.isFinite(ends.getTime()) || ends <= starts) {
        throw new Error("Dati appuntamento non validi");
      }
      const operation = editingAppointmentId
        ? await medoraSupabase.schema("medora").rpc("update_my_appointment", {
            p_organization_id: activeOrganizationId,
            p_appointment_id: editingAppointmentId,
            p_appointment_type: appointmentType,
            p_starts_at: starts.toISOString(),
            p_ends_at: ends.toISOString(),
            p_assigned_to: selectedAssignee || null,
          })
        : await medoraSupabase.schema("medora").rpc("create_my_appointment", {
            p_organization_id: activeOrganizationId,
            p_appointment_type: appointmentType,
            p_starts_at: starts.toISOString(),
            p_ends_at: ends.toISOString(),
            p_assigned_to: selectedAssignee || null,
          });
      if (operation.error) throw operation.error;
      setSelectedDate(date);
      setView("day");
      setEditingAppointmentId(null);
      setNotice(editingAppointmentId ? "Modifiche salvate." : "Appuntamento salvato nell'agenda dello studio.");
      await loadAppointments();
    } catch (reason) {
      setError(friendlyError(reason instanceof Error ? reason.message : ""));
    } finally {
      setBusy(false);
    }
  }

  function editAppointment(item: Appointment) {
    const starts = new Date(item.starts_at);
    const ends = new Date(item.ends_at);
    setEditingAppointmentId(item.id);
    setAppointmentType(item.appointment_type);
    setDate(localDate(starts));
    setTime(String(starts.getHours()).padStart(2, "0") + ":" + String(starts.getMinutes()).padStart(2, "0"));
    setDuration(String(Math.round((ends.getTime() - starts.getTime()) / 60_000)));
    setSelectedDate(localDate(starts));
    setView("day");
    setError("");
    setNotice("Stai modificando l'appuntamento selezionato.");
  }

  function stopEditing() {
    setEditingAppointmentId(null);
    setDate(today);
    setTime("09:00");
    setDuration("30");
    setAppointmentType("Visita");
    setNotice("");
    setError("");
  }

  async function cancelAppointment(id: string) {
    if (!activeOrganizationId) return;
    if (editingAppointmentId === id) stopEditing();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data, error: cancelError } = await medoraSupabase.schema("medora").rpc("cancel_my_appointment", {
        p_organization_id: activeOrganizationId,
        p_appointment_id: id,
      });
      if (cancelError) throw cancelError;
      if (data !== true) throw new Error("L'appuntamento non è più modificabile.");
      setNotice("Appuntamento annullato.");
      await loadAppointments();
    } catch (reason) {
      setError(friendlyError(reason instanceof Error ? reason.message : ""));
    } finally {
      setBusy(false);
    }
  }

  function movePeriod(direction: number) {
    const next = dateFromKey(selectedDate);
    next.setDate(next.getDate() + (view === "day" ? direction : direction * 7));
    setSelectedDate(localDate(next));
  }

  function exportCalendar() {
    const active = agendaAppointments.filter((item) => item.status !== "cancelled");
    if (active.length === 0) return;
    const escapeIcs = (value: string) => value
      .replace(/\\/g, "\\\\")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,")
      .replace(/\r?\n/g, "\\n");
    const formatUtc = (value: string) => new Date(value).toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");
    const events = active.map((item) => [
      "BEGIN:VEVENT",
      "UID:" + item.id + "@sanita360.local",
      "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z"),
      "DTSTART:" + formatUtc(item.starts_at),
      "DTEND:" + formatUtc(item.ends_at),
      "SUMMARY:" + escapeIcs(item.appointment_type),
      "END:VEVENT",
    ].join("\r\n"));
    const content = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//WorkPilot AI//Agenda//IT", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR"].join("\r\n");
    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = window.document.createElement("a");
    anchor.href = url;
    anchor.download = "agenda-sanita360.ics";
    window.document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const agendaAppointments = selectedAgenda === "all" ? appointments : appointments.filter((item) => (item.assigned_to || item.created_by) === selectedAgenda);
  const visibleAppointments = agendaAppointments.filter((item) =>
    view === "day" ? localDate(new Date(item.starts_at)) === selectedDate : weekDays.includes(localDate(new Date(item.starts_at)))
  );
  const canManageCalendars = ["owner", "admin", "professional"].includes(professionals.find((item) => item.user_subject === currentUserSubject)?.role ?? "");

  return (
    <div className="medora-content tool-content">
      <button className="back-link" type="button" onClick={onBack}>← Torna all'assistente</button>
      <div className="tool-intro">
        <span className="eyebrow-small">IL TUO STUDIO</span>
        <h1>La tua agenda</h1>
        <p>Gli appuntamenti vengono salvati nello spazio del tuo studio e restano disponibili dopo l'accesso.</p>
      </div>

      {!activeOrganizationId ? (
        <section className="agenda-live-empty">
          <span>▦</span><h2>Collega il tuo studio</h2>
          <p>Per salvare gli appuntamenti devi prima creare un account e lo spazio del tuo studio.</p>
          <button type="button" onClick={onOpenAccount}>Apri Area personale →</button>
        </section>
      ) : (
        <>
          
<div className="agenda-live-privacy"><b>Privacy dell'agenda</b><span>Inserisci solo il tipo di appuntamento. Non scrivere nomi, recapiti, diagnosi o altre informazioni sanitarie.</span></div>
<section className="agenda-live-privacy" aria-label="Collega calendari esterni">
  <b>Collega un calendario esterno</b>
  <span>Collega Google Calendar o Outlook. Puoi inviare e aggiornare gli appuntamenti di WorkPilot AI nel calendario esterno. WorkPilot AI resta l'agenda principale: le modifiche fatte direttamente su Google o Outlook non cambiano l'appuntamento interno e possono essere sovrascritte al prossimo aggiornamento. Condividiamo solo tipo e orario, mai nomi, recapiti o dati sanitari.</span>
  {canManageCalendars && <div className="agenda-calendar-actions">
    <button type="button" className="agenda-export-button" disabled={calendarBusy} onClick={() => void connectExternalCalendar("google")}>{calendarBusy ? "Attendi…" : "Collega Google Calendar"}</button>
    <button type="button" className="agenda-export-button" disabled={calendarBusy} onClick={() => void connectExternalCalendar("microsoft")}>{calendarBusy ? "Attendi…" : "Collega Outlook"}</button>
  </div>}
  {calendarError && <p className="agenda-demo-error" role="alert">{calendarError}</p>}
  {calendarConnections.length > 0 && <div className="agenda-appointment-list">
    {calendarConnections.map((connection) => <div className="agenda-demo-appointment" key={connection.id}>
      <div className="agenda-appointment-details"><b>{connection.provider === "google" ? "Google Calendar" : connection.provider === "microsoft" ? "Outlook" : connection.provider}</b><small>{connection.external_account_label ?? "Account collegato"} · {connection.status === "connected" ? "Collegato" : "Richiede attenzione"}</small></div>
      <div className="agenda-appointment-actions">
        {connection.status === "connected"
          ? <button type="button" className="agenda-edit-button" disabled={calendarBusy} onClick={() => void syncExternalCalendar(connection.id)}>Aggiorna</button>
          : connection.provider === "google" || connection.provider === "microsoft"
            ? connection.professional_subject === currentUserSubject
              ? <button type="button" className="agenda-edit-button" disabled={calendarBusy} onClick={() => void connectExternalCalendar(connection.provider as "google" | "microsoft")}>Ricollega</button>
              : <span>Ricollegamento riservato al professionista titolare</span>
            : <span>Integrazione non attiva</span>}
        <button type="button" className="agenda-cancel-appointment" disabled={calendarBusy} onClick={() => void disconnectExternalCalendar(connection.id)}>Scollega</button>
      </div>
    </div>)}
  </div>}
  <span>{externalBusySlots.length} fasce occupate importate nei prossimi 60 giorni. Gli orari servono a bloccare sovrapposizioni; titoli e dettagli degli eventi esterni non vengono salvati.</span>
  <span>GipoNext e AlfaDocs richiedono l'abilitazione delle rispettive API da parte dei fornitori. Google e Outlook richiedono la configurazione OAuth di WorkPilot AI.</span>
</section>
          <section className="agenda-demo-layout agenda-live-layout" aria-label="Agenda dello studio">
            <form className="agenda-create-card" onSubmit={addAppointment}>
              <div className="agenda-demo-card-heading">
                <span className="agenda-demo-icon">{editingAppointmentId ? "✎" : "＋"}</span>
                <div><h2>{editingAppointmentId ? "Modifica appuntamento" : "Nuovo appuntamento"}</h2><p>{editingAppointmentId ? "Aggiorna giorno, ora, tipo o durata." : "Si salva subito nel calendario dello studio."}</p></div>
              </div>
              <label className="agenda-field">Tipo di appuntamento
                <select value={appointmentType} onChange={(event) => setAppointmentType(event.target.value as Appointment["appointment_type"])}>
                  <option>Visita</option><option>Controllo</option><option>Terapia</option><option>Altro</option>
                </select>
              </label>
              <div className="agenda-field-row">
                <label className="agenda-field">Giorno<input type="date" min={today} value={date} onChange={(event) => setDate(event.target.value)} /></label>
                <label className="agenda-field">Ora<input type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label>
              </div>
              {professionals.length > 1 && <label className="agenda-field">Agenda del professionista\n                <select value={selectedAssignee} onChange={(event) => setSelectedAssignee(event.target.value)} disabled={professionals.find((item) => item.user_subject === currentUserSubject)?.role === "professional"}>\n                  {professionals.map((person) => <option key={person.user_subject} value={person.user_subject}>{person.email} · {roleName(person.role)}</option>)}\n                </select>\n              </label>}\n              <label className="agenda-field">Durata
                <select value={duration} onChange={(event) => setDuration(event.target.value)}>
                  <option value="15">15 minuti</option><option value="20">20 minuti</option><option value="30">30 minuti</option><option value="45">45 minuti</option><option value="60">1 ora</option><option value="90">1 ora e 30</option><option value="120">2 ore</option>
                </select>
              </label>
              {error && <p className="agenda-demo-error" role="alert">{error}</p>}
              {notice && <p className="account-live-success" role="status">{notice}</p>}
              <button className="agenda-add-button" type="submit" disabled={busy}>{busy ? "Salvataggio…" : editingAppointmentId ? "Salva modifiche" : "Salva appuntamento"} <span>→</span></button>
              {editingAppointmentId && <button type="button" className="agenda-cancel-edit" onClick={stopEditing} disabled={busy}>Annulla modifica</button>}
            </form>

            <div className="agenda-calendar-card">
              <div className="agenda-calendar-top">
                <div><span className="eyebrow-small">CALENDARIO DELLO STUDIO</span><h2>{view === "day" ? readableDate(selectedDate) : "Settimana del " + readableDate(weekDays[0], { day: "numeric", month: "long" })}</h2></div>
                <div className="agenda-view-switch" role="group" aria-label="Visualizzazione calendario">
                  <button type="button" className={view === "day" ? "active" : ""} onClick={() => setView("day")}>Giorno</button>
                  <button type="button" className={view === "week" ? "active" : ""} onClick={() => setView("week")}>Settimana</button>
                </div>
              </div>
              {professionals.length > 1 && <div className="agenda-calendar-actions agenda-calendar-filter"><label>Visualizza agenda <select value={selectedAgenda} onChange={(event) => setSelectedAgenda(event.target.value)}><option value="all">Tutti i professionisti</option>{professionals.map((person) => <option key={person.user_subject} value={person.user_subject}>{person.email}</option>)}</select></label></div>}\n              <div className="agenda-calendar-actions">
                <button type="button" className="agenda-export-button" onClick={exportCalendar} disabled={!appointments.some((item) => item.status !== "cancelled")}>Scarica calendario .ics</button>
                <span>Puoi sincronizzare gli appuntamenti con Google Calendar e Outlook dal collegamento esterno.</span>
              </div>
              <div className="agenda-calendar-nav">
                <button type="button" onClick={() => movePeriod(-1)} aria-label="Periodo precedente">←</button>
                <button type="button" onClick={() => {setSelectedDate(today);setDate(today);}} className="agenda-today-button">Oggi</button>
                <button type="button" onClick={() => movePeriod(1)} aria-label="Periodo successivo">→</button>
                <label className="agenda-jump-date">Vai al giorno <input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} /></label>
              </div>
              {view === "week" && <div className="agenda-week-strip">
                {weekDays.map((day) => {
                  const count = agendaAppointments.filter((item) => localDate(new Date(item.starts_at)) === day && item.status !== "cancelled").length;
                  return <button type="button" key={day} className={selectedDate === day ? "selected" : ""} onClick={() => {setSelectedDate(day);setView("day");}}>
                    <small>{readableDate(day, { weekday: "short" })}</small><b>{dateFromKey(day).getDate()}</b><i>{count ? count + " app." : "—"}</i>
                  </button>;
                })}
              </div>}
              <div className="agenda-appointment-list" aria-live="polite">
                {loading ? <div className="agenda-demo-empty"><b>Caricamento agenda…</b></div> :
                  visibleAppointments.length === 0 ? <div className="agenda-demo-empty"><span>▦</span><b>Nessun appuntamento</b><p>In questo periodo non ci sono appuntamenti salvati.</p></div> :
                  visibleAppointments.map((item) => (
                    <article className={"agenda-demo-appointment " + (item.status === "cancelled" ? "is-cancelled" : "")} key={item.id}>
                      <div className="agenda-appointment-time"><b>{readableTime(item.starts_at)}</b><small>{Math.round((new Date(item.ends_at).getTime() - new Date(item.starts_at).getTime()) / 60_000)} min</small></div>
                      <div className="agenda-appointment-details"><b>{item.appointment_type}</b><small>{readableDate(localDate(new Date(item.starts_at)), { weekday: "short", day: "numeric", month: "short" })} · {readableStatus(item.status)}</small></div>
                      {item.status !== "cancelled" && item.status !== "completed" && new Date(item.starts_at).getTime() > Date.now() && <div className="agenda-appointment-actions"><button type="button" className="agenda-edit-button" aria-label={"Modifica " + item.appointment_type + " del " + readableDate(localDate(new Date(item.starts_at)))} disabled={busy} onClick={() => editAppointment(item)}>Modifica</button><button type="button" className="agenda-cancel-appointment" aria-label={"Annulla " + item.appointment_type + " del " + readableDate(localDate(new Date(item.starts_at)))} disabled={busy} onClick={() => void cancelAppointment(item.id)}>Annulla</button></div>}
                    </article>
                  ))
                }
              </div>
              <div className="agenda-demo-count">{agendaAppointments.length} appuntamenti nel periodo visualizzato</div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
