import { describe, expect, it } from "vitest";
import {
  buildGoogleCalendarEventPayload,
  buildMicrosoftCalendarEventPayload,
} from "../src/server/medora/calendar-event-payload";

const appointment = {
  id: "appointment-123",
  starts_at: "2026-12-20T09:00:00.000Z",
  ends_at: "2026-12-20T09:30:00.000Z",
  appointment_type: "Terapia",
  assigned_to: "professional-123",
  created_by: "professional-123",
  patient_name: "Paziente Esempio",
  diagnosis: "Dato clinico da non condividere",
  notes: "Nota clinica da non condividere",
};

describe("Sanità360 external calendar payload privacy", () => {
  it("sends only generic title and timing to Google Calendar", () => {
    const payload = buildGoogleCalendarEventPayload(appointment);
    expect(payload).toEqual({
      summary: "Appuntamento",
      start: { dateTime: "2026-12-20T09:00:00.000Z" },
      end: { dateTime: "2026-12-20T09:30:00.000Z" },
      visibility: "private",
      guestsCanInviteOthers: false,
      guestsCanModify: false,
      guestsCanSeeOtherGuests: false,
      extendedProperties: { private: { sanita360: "true" } },
    });
    const serialized = JSON.stringify(payload);
    for (const sensitive of ["Paziente Esempio", "Dato clinico", "Nota clinica", "Terapia", "professional-123"]) {
      expect(serialized).not.toContain(sensitive);
    }
  });

  it("sends only generic title and UTC timing to Outlook", () => {
    const payload = buildMicrosoftCalendarEventPayload(appointment);
    expect(payload).toEqual({
      subject: "Appuntamento",
      start: { dateTime: "2026-12-20T09:00:00.000", timeZone: "UTC" },
      end: { dateTime: "2026-12-20T09:30:00.000", timeZone: "UTC" },
      sensitivity: "private",
      showAs: "busy",
    });
    const serialized = JSON.stringify(payload);
    for (const sensitive of ["Paziente Esempio", "Dato clinico", "Nota clinica", "Terapia", "professional-123"]) {
      expect(serialized).not.toContain(sensitive);
    }
  });

  it("adds a stable idempotency key only when creating an Outlook event", () => {
    const createPayload = buildMicrosoftCalendarEventPayload(appointment, true);
    expect(createPayload.transactionId).toMatch(/^sanita360-[a-f0-9]{64}$/);
    expect(buildMicrosoftCalendarEventPayload(appointment, true).transactionId)
      .toBe(createPayload.transactionId);
    expect(buildMicrosoftCalendarEventPayload(appointment)).not.toHaveProperty("transactionId");
  });
  it("rejects invalid, zero-length, and reversed appointment intervals", () => {
    for (const invalid of [
      { ...appointment, starts_at: "not-a-date" },
      { ...appointment, ends_at: "not-a-date" },
      { ...appointment, ends_at: appointment.starts_at },
      { ...appointment, starts_at: appointment.ends_at },
    ]) {
      expect(() => buildGoogleCalendarEventPayload(invalid)).toThrow(/Intervallo appuntamento non valido/);
      expect(() => buildMicrosoftCalendarEventPayload(invalid)).toThrow(/Intervallo appuntamento non valido/);
    }
  });

});
