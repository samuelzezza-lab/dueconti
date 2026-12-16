import { describe, expect, it } from "vitest";
import { parseCsvDate, parseCsvMoney, parseCsvRows } from "../src/lib/operator/csv";

describe("CSV import helpers", () => {
  it("accepts valid ISO and Italian dates and rejects impossible dates", () => {
    expect(parseCsvDate("2026-12-14")).toBe("2026-12-14");
    expect(parseCsvDate("14/12/2026")).toBe("2026-12-14");
    expect(parseCsvDate("31.01.2026")).toBe("2026-01-31");
    expect(parseCsvDate("31/02/2026")).toBeNull();
    expect(parseCsvDate("not-a-date")).toBeNull();
  });

  it("parses Italian and international currency formats into cents", () => {
    expect(parseCsvMoney("1.234,56")).toBe(123456);
    expect(parseCsvMoney("€ 1.234,56")).toBe(123456);
    expect(parseCsvMoney("1234,56")).toBe(123456);
    expect(parseCsvMoney("1,234.56")).toBe(123456);
    expect(parseCsvMoney("1250.00")).toBe(125000);
    expect(parseCsvMoney("1.234")).toBe(123400);
    expect(parseCsvMoney("1.234.567")).toBe(123456700);
    expect(parseCsvMoney("non valido")).toBe(0);
  });

  it("parses semicolon CSV, escaped quotes, quoted separators and CRLF", () => {
    const rows = parseCsvRows('cliente;numero;note\r\n"Studio; Rossi";FT-01;"Nota ""urgente"""\r\n');
    expect(rows).toEqual([
      ["cliente", "numero", "note"],
      ["Studio; Rossi", "FT-01", 'Nota "urgente"'],
    ]);
  });

  it("parses tab-delimited CSV and quoted line breaks", () => {
    const rows = parseCsvRows('cliente\tnote\nStudio\t"prima riga\nseconda riga"\n');
    expect(rows).toEqual([["cliente", "note"], ["Studio", "prima riga\nseconda riga"]]);
  });

  it("rejects unclosed quoted fields", () => {
    expect(() => parseCsvRows('cliente;note\nStudio;"test')).toThrow("virgolette");
  });
});
