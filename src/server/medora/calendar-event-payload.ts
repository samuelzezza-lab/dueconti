import { calendarEventTransactionId } from "@/server/medora/calendar-provider";

export type CalendarEventPayloadInput = {
  id: string;
  starts_at: string;
  ends_at: string;
};

/**
 * Deliberately allowlists only appointment timing and a generic label.
 * Never pass patient identifiers, appointment type, notes, or clinical data
 * to third-party calendars.
 */
export function buildGoogleCalendarEventPayload(appointment: CalendarEventPayloadInput) {
  return {
    summary: "Appuntamento",
    start: { dateTime: new Date(appointment.starts_at).toISOString() },
    end: { dateTime: new Date(appointment.ends_at).toISOString() },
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
  return {
    subject: "Appuntamento",
    start: {
      dateTime: new Date(appointment.starts_at).toISOString().replace("Z", ""),
      timeZone: "UTC",
    },
    end: {
      dateTime: new Date(appointment.ends_at).toISOString().replace("Z", ""),
      timeZone: "UTC",
    },
    sensitivity: "private",
    showAs: "busy",
    ...(forCreate ? { transactionId: calendarEventTransactionId(appointment.id) } : {}),
  };
}
