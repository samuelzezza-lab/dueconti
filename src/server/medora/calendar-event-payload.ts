import { calendarEventTransactionId } from "./calendar-provider";

export type CalendarEventPayloadInput = {
  id: string;
  starts_at: string;
  ends_at: string;
};

/**
 * Deliberately allowlists only appointment timing and a generic label.
 * Never pass patient identifiers, appointment type, notes, or clinical data
 * to third-party calendars. Reject invalid or reversed intervals before any
 * provider request so malformed database rows cannot create corrupt events.
 */
function normalizedInterval(appointment: CalendarEventPayloadInput) {
  const start = Date.parse(appointment.starts_at);
  const end = Date.parse(appointment.ends_at);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    throw new Error("Intervallo appuntamento non valido per la sincronizzazione calendario.");
  }
  return { start: new Date(start).toISOString(), end: new Date(end).toISOString() };
}

export function buildGoogleCalendarEventPayload(appointment: CalendarEventPayloadInput) {
  const interval = normalizedInterval(appointment);
  return {
    summary: "Appuntamento",
    start: { dateTime: interval.start },
    end: { dateTime: interval.end },
    visibility: "private",
    guestsCanInviteOthers: false,
    guestsCanModify: false,
    guestsCanSeeOtherGuests: false,
    extendedProperties: { private: { sanita360: "true" } },
  };
}

export function buildMicrosoftCalendarEventPayload(
  appointment: CalendarEventPayloadInput,
  forCreate = false,
) {
  const interval = normalizedInterval(appointment);
  return {
    subject: "Appuntamento",
    start: {
      dateTime: interval.start.replace("Z", ""),
      timeZone: "UTC",
    },
    end: {
      dateTime: interval.end.replace("Z", ""),
      timeZone: "UTC",
    },
    sensitivity: "private",
    showAs: "busy",
    ...(forCreate ? { transactionId: calendarEventTransactionId(appointment.id) } : {}),
  };
}
