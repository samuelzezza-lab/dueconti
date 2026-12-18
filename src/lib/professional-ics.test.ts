import { describe, expect, it } from "vitest";
import { buildProfessionalCalendarIcs } from "./professional-ics";

const fixedNow = new Date("2026-12-18T12:00:00.000Z");
const unfold = (value: string) => value.replace(/\r\n[ ]/g, "");
const base = {
  id: "job-123",
  title: "Installazione impianto",
  description: "Verifica quadro elettrico",
  startsAt: "2026-12-19T09:00:00.000Z",
  endsAt: "2026-12-19T10:00:00.000Z",
};

describe("buildProfessionalCalendarIcs", () => {
  it("creates a CRLF-delimited UTC calendar without customer identity", () => {
    const result = buildProfessionalCalendarIcs([base], fixedNow);
    expect(result).toContain("\r\nBEGIN:VEVENT\r\n");
    expect(result).toContain("DTSTAMP:20261218T120000Z");
    expect(result).toContain("DTSTART:20261219T090000Z");
    expect(result).toContain("DTEND:20261219T100000Z");
    expect(result).not.toContain("Cliente:");
    expect(result.endsWith("\r\n")).toBe(true);
  });

  it("escapes delimiters and prevents CRLF property injection", () => {
    const result = buildProfessionalCalendarIcs([{
      ...base,
      title: "Lavoro, urgente; confermato",
      description: "Prima riga\r\nATTENDEE:intruso@example.com",
    }], fixedNow);
    expect(result).toContain("SUMMARY:Lavoro\\, urgente\\; confermato");
    expect(result).toContain("DESCRIPTION:Prima riga\\nATTENDEE:intruso@example.com");
    expect(result).not.toContain("\r\nATTENDEE:");
  });

  it("folds long UTF-8 lines at no more than 75 octets", () => {
    const result = buildProfessionalCalendarIcs([{ ...base, title: "è".repeat(90) }], fixedNow);
    for (const line of result.split("\r\n")) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it("rejects incomplete and invalid appointment intervals", () => {
    expect(() => buildProfessionalCalendarIcs([{ ...base, title: "" }], fixedNow)).toThrow();
    expect(() => buildProfessionalCalendarIcs([{ ...base, endsAt: base.startsAt }], fixedNow)).toThrow();
    expect(() => buildProfessionalCalendarIcs([{ ...base, startsAt: "not-a-date" }], fixedNow)).toThrow();
  });

  it("supports an empty calendar without emitting fake appointments", () => {
    const result = buildProfessionalCalendarIcs([], fixedNow);
    expect(result).toContain("BEGIN:VCALENDAR");
    expect(result).toContain("END:VCALENDAR");
    expect(result).not.toContain("BEGIN:VEVENT");
  });
  it("escapes literal backslashes before punctuation", () => {
    const result = unfold(buildProfessionalCalendarIcs([{ ...base, title: "Percorso \\ server, pronto" }], fixedNow));
    expect(result).toContain("SUMMARY:Percorso \\\\ server\\, pronto");
  });
  it("removes prohibited control characters from text properties", () => {
    const result = unfold(buildProfessionalCalendarIcs([{ ...base, title: "Lavoro\u0001\u0007 sicuro" }], fixedNow));
    expect(result).toContain("SUMMARY:Lavoro sicuro");
    expect(result).not.toContain("\u0001");
  });
  it("converts offset timestamps to UTC before export", () => {
    const result = buildProfessionalCalendarIcs([{ ...base, startsAt: "2026-12-19T10:00:00+01:00", endsAt: "2026-12-19T11:00:00+01:00" }], fixedNow);
    expect(result).toContain("DTSTART:20261219T090000Z");
    expect(result).toContain("DTEND:20261219T100000Z");
  });
  it("exports multiple appointments as separate VEVENT blocks", () => {
    const result = buildProfessionalCalendarIcs([base, { ...base, id: "job-456", title: "Secondo lavoro" }], fixedNow);
    expect(result.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(result.match(/END:VEVENT/g)).toHaveLength(2);
    expect(result).toContain("UID:job-456@sanita360");
  });
  it("omits an empty description property", () => {
    const result = buildProfessionalCalendarIcs([{ ...base, description: "" }], fixedNow);
    expect(result).not.toContain("DESCRIPTION:");
  });
  it("folds long lines without splitting Unicode surrogate pairs", () => {
    const result = buildProfessionalCalendarIcs([{ ...base, title: "😀".repeat(80) }], fixedNow);
    for (const line of result.split("\r\n")) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
      expect(line.endsWith("\uD83D")).toBe(false);
    }
  });
  it("keeps every physical content line within 75 UTF-8 octets", () => {
    const result = buildProfessionalCalendarIcs([{ ...base, title: "é".repeat(100), description: "à".repeat(120) }], fixedNow);
    for (const line of result.split("\r\n")) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
  });
  it("rejects an invalid end timestamp", () => {
    expect(() => buildProfessionalCalendarIcs([{ ...base, endsAt: "not-a-date" }], fixedNow)).toThrow();
  });
  it("escapes event identifiers so they cannot inject calendar properties", () => {
    const result = unfold(buildProfessionalCalendarIcs([{ ...base, id: "job\r\nATTENDEE:intruso" }], fixedNow));
    expect(result).toContain("UID:job\\nATTENDEE:intruso@sanita360");
    expect(result).not.toContain("\\r\\nATTENDEE:");
  });
  it("rejects an invalid calendar generation timestamp", () => {
    expect(() => buildProfessionalCalendarIcs([base], new Date(Number.NaN))).toThrow();
  });
  it("removes prohibited control bytes from descriptions as well as titles", () => {
    const result = unfold(buildProfessionalCalendarIcs([{ ...base, description: "Dettaglio\\u0000\\u001F valido" }], fixedNow));
    expect(result).toContain("DESCRIPTION:Dettaglio valido");
    expect(result).not.toContain("\\u0000");
  });
});
