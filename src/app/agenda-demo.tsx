"use client";

import { FormEvent, useMemo, useState } from "react";

type Appointment = {
  id: string;
  title: string;
  date: string;
  time: string;
  duration: number;
};

type View = "day" | "week";

function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function mondayOf(value: string) {
  const date = new Date(`${value}T12:00:00`);
  const weekday = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - weekday);
  return date;
}

function dateKey(date: Date) {
  return localDate(date);
}

function readableDate(value: string, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("it-IT", options ?? { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    .format(new Date(`${value}T12:00:00`));
}

export default function AgendaDemo({ onBack }: { onBack: () => void }) {
  const today = localDate();
  const [selectedDate, setSelectedDate] = useState(today);
  const [view, setView] = useState<View>("week");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("09:00");
  const [duration, setDuration] = useState("30");
  const [error, setError] = useState("");

  const weekDays = useMemo(() => {
    const monday = mondayOf(selectedDate);
    return Array.from({ length: 7 }, (_, index) => {
      const current = new Date(monday);
      current.setDate(monday.getDate() + index);
      return dateKey(current);
    });
  }, [selectedDate]);

  const visibleAppointments = useMemo(() => {
    return appointments
      .filter((appointment) => view === "day"
        ? appointment.date === selectedDate
        : weekDays.includes(appointment.date))
      .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  }, [appointments, selectedDate, view, weekDays]);

  function movePeriod(direction: number) {
    const next = new Date(`${selectedDate}T12:00:00`);
    next.setDate(next.getDate() + (view === "day" ? direction : direction * 7));
    setSelectedDate(localDate(next));
  }

  function addAppointment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Inserisci il titolo dell'appuntamento.");
      return;
    }
    const newStart = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
    const newEnd = newStart + Number(duration);
    const overlaps = appointments.some((item) => {
      if (item.date !== date) return false;
      const start = Number(item.time.slice(0, 2)) * 60 + Number(item.time.slice(3, 5));
      return newStart < start + item.duration && start < newEnd;
    });
    if (overlaps) {
      setError("C'è già un appuntamento in questa fascia oraria. Scegli un altro orario.");
      return;
    }
    setAppointments((current) => [...current, {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      title: cleanTitle,
      date,
      time,
      duration: Number(duration),
    }]);
    setSelectedDate(date);
    setTitle("");
    setError("");
  }

  function exportCalendar() {
    if (appointments.length === 0) return;
    const escapeIcs = (value: string) => value
      .replace(/\\/g, "\\\\")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,")
      .replace(/\r?\n/g, "\\n");
    const formatUtc = (day: string, clock: string) => {
      const [year, month, dayOfMonth] = day.split("-").map(Number);
      const [hours, minutes] = clock.split(":").map(Number);
      return new Date(year, month - 1, dayOfMonth, hours, minutes)
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d{3}Z$/, "Z");
    };
    const events = appointments.map((item) => {
      const [hours, minutes] = item.time.split(":").map(Number);
      const start = new Date(`${item.date}T12:00:00`);
      start.setHours(hours, minutes, 0, 0);
      const end = new Date(start.getTime() + item.duration * 60_000);
      const endDate = localDate(end);
      const endTime = `${String(end.getHours()).padStart(2, "0")}:${String(end.getMinutes()).padStart(2, "0")}`;
      return [
        "BEGIN:VEVENT",
        `UID:${item.id}@sanita360.local`,
        `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z")}`,
        `DTSTART:${formatUtc(item.date, item.time)}`,
        `DTEND:${formatUtc(endDate, endTime)}`,
        `SUMMARY:${escapeIcs(item.title)}`,
        "END:VEVENT",
      ].join("\r\n");
    });
    const content = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sanità360//Agenda di prova//IT", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR"].join("\r\n");
    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = window.document.createElement("a");
    anchor.href = url;
    anchor.download = "agenda-sanita360.ics";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function removeAppointment(id: string) {
    setAppointments((current) => current.filter((item) => item.id !== id));
  }

  return (
    <div className="medora-content tool-content">
      <button className="back-link" type="button" onClick={onBack}>← Torna all’inizio</button>
      <div className="tool-intro">
        <span className="eyebrow-small">IL TUO STUDIO</span>
        <h1>La tua agenda</h1>
        <p>Organizza gli appuntamenti in un calendario semplice. In questa anteprima puoi provarne l’inserimento, consultare giorno e settimana e scaricare un calendario.</p>
      </div>

      <div className="agenda-demo-warning" role="note">
        <b>Ambiente di prova</b>
        <p>Non inserire nomi, recapiti o informazioni sanitarie reali. Usa solo titoli di prova, senza nomi o dati di pazienti. Gli appuntamenti restano temporanei in questa schermata e vengono cancellati quando la ricarichi: non sono salvati su un account.</p>
      </div>

      <section className="agenda-demo-layout" aria-label="Agenda dimostrativa">
        <form className="agenda-create-card" onSubmit={addAppointment}>
          <div className="agenda-demo-card-heading">
            <span className="agenda-demo-icon">＋</span>
            <div><h2>Nuovo appuntamento</h2><p>Aggiungi un appuntamento di prova.</p></div>
          </div>
          <label className="agenda-field">Titolo dell'appuntamento
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={70} placeholder="Es. Visita di controllo" />
          </label>
          <div className="agenda-field-row">
            <label className="agenda-field">Giorno
              <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </label>
            <label className="agenda-field">Ora
              <input type="time" value={time} onChange={(event) => setTime(event.target.value)} />
            </label>
          </div>
          <label className="agenda-field">Durata
            <select value={duration} onChange={(event) => setDuration(event.target.value)}>
              <option value="15">15 minuti</option>
              <option value="20">20 minuti</option>
              <option value="30">30 minuti</option>
              <option value="45">45 minuti</option>
              <option value="60">1 ora</option>
              <option value="90">1 ora e 30</option>
              <option value="120">2 ore</option>
            </select>
          </label>
          {error && <p className="agenda-demo-error" role="alert">{error}</p>}
          <button className="agenda-add-button" type="submit">Aggiungi all'agenda <span>→</span></button>
        </form>

        <div className="agenda-calendar-card">
          <div className="agenda-calendar-top">
            <div><span className="eyebrow-small">CALENDARIO</span><h2>{view === "day" ? readableDate(selectedDate) : `Settimana del ${readableDate(weekDays[0], { day: "numeric", month: "long" })}`}</h2></div>
            <div className="agenda-view-switch" role="group" aria-label="Visualizzazione calendario">
              <button type="button" className={view === "day" ? "active" : ""} onClick={() => setView("day")}>Giorno</button>
              <button type="button" className={view === "week" ? "active" : ""} onClick={() => setView("week")}>Settimana</button>
            </div>
          </div>
          <div className="agenda-calendar-nav">
            <button type="button" onClick={() => movePeriod(-1)} aria-label="Periodo precedente">←</button>
            <button type="button" onClick={() => { setSelectedDate(today); setDate(today); }} className="agenda-today-button">Oggi</button>
            <button type="button" onClick={() => movePeriod(1)} aria-label="Periodo successivo">→</button>
            <label className="agenda-jump-date">Vai al giorno <input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} /></label>\n            <button type="button" className="agenda-export-button" disabled={appointments.length === 0} onClick={exportCalendar}>Scarica .ics</button>
          </div>
          {view === "week" && <div className="agenda-week-strip">
            {weekDays.map((day) => {
              const count = appointments.filter((item) => item.date === day).length;
              return <button type="button" key={day} className={selectedDate === day ? "selected" : ""} onClick={() => { setSelectedDate(day); setView("day"); }}>
                <small>{readableDate(day, { weekday: "short" })}</small><b>{new Date(`${day}T12:00:00`).getDate()}</b><i>{count ? `${count} app.` : "—"}</i>
              </button>;
            })}
          </div>}
          <div className="agenda-appointment-list" aria-live="polite">
            {visibleAppointments.length === 0 ? (
              <div className="agenda-demo-empty"><span>▦</span><b>Nessun appuntamento</b><p>{view === "day" ? "Per questo giorno non hai ancora aggiunto appuntamenti." : "In questa settimana non hai ancora aggiunto appuntamenti."}</p></div>
            ) : visibleAppointments.map((item) => (
              <article className="agenda-demo-appointment" key={item.id}>
                <div className="agenda-appointment-time"><b>{item.time}</b><small>{item.duration} min</small></div>
                <div className="agenda-appointment-details"><b>{item.title}</b><small>{readableDate(item.date, { weekday: "short", day: "numeric", month: "short" })}</small></div>
                <button type="button" onClick={() => removeAppointment(item.id)} aria-label={`Elimina appuntamento ${item.title}`}>Elimina</button>
              </article>
            ))}
          </div>
          <div className="agenda-demo-count">{appointments.length} {appointments.length === 1 ? "appuntamento inserito" : "appuntamenti inseriti"} in questa sessione di prova</div>
        </div>
      </section>

      <section className="agenda-integrations-card">
        <div><h2>Continua a usare il calendario che conosci</h2><p>In futuro potrai richiedere il collegamento dei calendari già usati dallo studio. Il collegamento sarà facoltativo e richiederà la tua autorizzazione.</p></div>
        <div className="agenda-integration-list">
          <span>Google Calendar <small>Non ancora disponibile</small></span>
          <span>Microsoft Outlook <small>Da collegare</small></span>
          <span>GipoNext <small>Da collegare</small></span>
          <span>AlfaDocs <small>Da collegare</small></span>
        </div>
      </section>
    </div>
  );
}
