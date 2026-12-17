export type CalendarBusyInterval = { start: string; end: string };

type GoogleFreeBusyCalendar = {
  errors?: Array<{ domain?: string; reason?: string }>;
  busy?: Array<{ start?: string; end?: string }>;
};

type MicrosoftSchedule = {
  error?: { code?: string; message?: string };
  scheduleItems?: Array<{
    start?: { dateTime?: string };
    end?: { dateTime?: string };
    status?: string;
  }>;
};

function validInterval(start: unknown, end: unknown): start is string {
  return typeof start === "string" && typeof end === "string" &&
    Number.isFinite(Date.parse(start)) && Number.isFinite(Date.parse(end)) &&
    Date.parse(end) > Date.parse(start);
}

/**
 * A successful HTTP response is not enough: providers can return per-calendar
 * errors in a 200 response. Never interpret a missing/error payload as an empty
 * calendar, because that would erase known busy slots and permit double booking.
 */
export function parseGoogleFreeBusy(
  payload: { calendars?: Record<string, GoogleFreeBusyCalendar> },
  calendarId: string,
): CalendarBusyInterval[] {
  const calendar = payload.calendars?.[calendarId];
  if (!calendar || (calendar.errors?.length ?? 0) > 0 || !Array.isArray(calendar.busy)) {
    throw new Error("Google Calendar non ha confermato le disponibilità del calendario selezionato.");
  }
  return calendar.busy.map((slot) => {
    if (!validInterval(slot.start, slot.end)) {
      throw new Error("Google Calendar ha restituito una fascia oraria non valida.");
    }
    return { start: slot.start, end: slot.end! };
  });
}

export function parseMicrosoftSchedule(
  payload: { value?: MicrosoftSchedule[] },
): CalendarBusyInterval[] {
  if (!Array.isArray(payload.value) || payload.value.length !== 1) {
    throw new Error("Outlook non ha restituito la disponibilità dell'account collegato.");
  }
  const schedule = payload.value[0];
  if (schedule.error || !Array.isArray(schedule.scheduleItems)) {
    throw new Error("Outlook non ha confermato le disponibilità dell'account collegato.");
  }
  return schedule.scheduleItems
    .filter((slot) => slot.status !== "free")
    .map((slot) => {
      if (!validInterval(slot.start?.dateTime, slot.end?.dateTime)) {
        throw new Error("Outlook ha restituito una fascia oraria non valida.");
      }
      return { start: slot.start!.dateTime!, end: slot.end!.dateTime! };
    });
}
