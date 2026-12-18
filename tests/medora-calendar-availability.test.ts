import { describe, expect, it } from "vitest";
import { parseGoogleFreeBusy, parseMicrosoftSchedule } from "../src/server/medora/calendar-availability";

describe("Sanità360 external calendar availability", () => {
  it("accepts a confirmed empty Google calendar", () => {
    expect(parseGoogleFreeBusy({ calendars: { primary: { busy: [] } } }, "primary")).toEqual([]);
  });

  it("rejects Google per-calendar errors instead of treating them as free time", () => {
    expect(() => parseGoogleFreeBusy({
      calendars: { primary: { errors: [{ domain: "global", reason: "notFound" }], busy: [] } },
    }, "primary")).toThrow(/non ha confermato/);
  });

  it("rejects a missing Google calendar result", () => {
    expect(() => parseGoogleFreeBusy({ calendars: {} }, "primary")).toThrow(/non ha confermato/);
  });

  it("rejects malformed Google intervals", () => {
    expect(() => parseGoogleFreeBusy({
      calendars: { primary: { busy: [{ start: "not-a-date", end: "also-not-a-date" }] } },
    }, "primary")).toThrow(/fascia oraria non valida/);
  });

  it("rejects zero-length and reversed busy intervals while preserving valid offset timestamps", () => {
    for (const interval of [
      { start: "2026-12-18T09:00:00Z", end: "2026-12-18T09:00:00Z" },
      { start: "2026-12-18T10:00:00Z", end: "2026-12-18T09:00:00Z" },
    ]) {
      expect(() => parseGoogleFreeBusy({ calendars: { primary: { busy: [interval] } } }, "primary"))
        .toThrow(/fascia oraria non valida/);
    }
    expect(parseGoogleFreeBusy({
      calendars: { primary: { busy: [{ start: "2026-12-18T10:00:00+01:00", end: "2026-12-18T10:30:00+01:00" }] } },
    }, "primary")).toEqual([{
      start: "2026-12-18T10:00:00+01:00",
      end: "2026-12-18T10:30:00+01:00",
    }]);
  });

  it("keeps only busy Microsoft schedule items", () => {
    expect(parseMicrosoftSchedule({ value: [{
      scheduleItems: [
        { start: { dateTime: "2026-12-18T09:00:00" }, end: { dateTime: "2026-12-18T09:30:00" }, status: "busy" },
        { start: { dateTime: "2026-12-18T09:30:00" }, end: { dateTime: "2026-12-18T10:00:00" }, status: "free" },
      ],
    }] })).toEqual([{ start: "2026-12-18T09:00:00", end: "2026-12-18T09:30:00" }]);
  });

  it("rejects Microsoft per-schedule errors instead of clearing busy slots", () => {
    expect(() => parseMicrosoftSchedule({ value: [{ error: { code: "ErrorAccessDenied" }, scheduleItems: [] }] }))
      .toThrow(/non ha confermato/);
  });

  it("rejects absent Microsoft schedule data", () => {
    expect(() => parseMicrosoftSchedule({ value: [] })).toThrow(/non ha restituito/);
  });

  it("rejects malformed Microsoft intervals", () => {
    expect(() => parseMicrosoftSchedule({ value: [{
      scheduleItems: [{ start: { dateTime: "bad" }, end: { dateTime: "bad" }, status: "busy" }],
    }] })).toThrow(/fascia oraria non valida/);
  });

  it("treats unknown Outlook schedule statuses as unavailable rather than free", () => {
    expect(parseMicrosoftSchedule({ value: [{
      scheduleItems: [{
        start: { dateTime: "2026-12-18T11:00:00" },
        end: { dateTime: "2026-12-18T11:30:00" },
        status: "tentative-or-unknown",
      }],
    }] })).toEqual([{ start: "2026-12-18T11:00:00", end: "2026-12-18T11:30:00" }]);
  });

});
