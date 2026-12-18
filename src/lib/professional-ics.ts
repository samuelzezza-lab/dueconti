function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function utcStamp(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) throw new TypeError("Data appuntamento non valida.");
  return date.toISOString().replace(/[-:]/g, "").replace(/\.000Z$/, "Z");
}

function foldLine(line: string): string {
  const chunks: string[] = [];
  let current = "";
  let bytes = 0;
  const encoder = new TextEncoder();
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > 75 && current) {
      chunks.push(current);
      current = " ";
      bytes = 1;
    }
    current += character;
    bytes += size;
  }
  chunks.push(current);
  return chunks.join("\r\n");
}

export type IcsAppointment = {
  id: string;
  title: string;
  description?: string | null;
  startsAt: string;
  endsAt: string;
};

/** Build a privacy-minimized RFC 5545 calendar; customer identity is never included. */
export function buildProfessionalCalendarIcs(appointments: IcsAppointment[], now = new Date()): string {
  const events = appointments.map((appointment) => {
    if (!appointment.id || !appointment.title || !appointment.startsAt || !appointment.endsAt) {
      throw new TypeError("Appuntamento incompleto.");
    }
    const start = utcStamp(appointment.startsAt);
    const end = utcStamp(appointment.endsAt);
    if (Date.parse(appointment.endsAt) <= Date.parse(appointment.startsAt)) {
      throw new TypeError("Intervallo appuntamento non valido.");
    }
    return [
      "BEGIN:VEVENT",
      "UID:" + escapeText(appointment.id) + "@sanita360",
      "DTSTAMP:" + utcStamp(now.toISOString()),
      "DTSTART:" + start,
      "DTEND:" + end,
      "SUMMARY:" + escapeText(appointment.title),
      ...(appointment.description ? ["DESCRIPTION:" + escapeText(appointment.description)] : []),
      "END:VEVENT",
    ].map(foldLine).join("\r\n");
  });
  const header = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sanita360//Agenda professionale//IT", "CALSCALE:GREGORIAN"].map(foldLine);
  return [...header, ...events, "END:VCALENDAR", ""].join("\r\n");
}
