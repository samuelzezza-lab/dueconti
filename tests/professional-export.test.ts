import { describe, expect, it } from "vitest";
import {
  buildProfessionalPrintHtml,
  buildProfessionalTextDocument,
  professionalDocumentFilename,
  professionalDocumentTitle,
} from "../src/lib/professional-export";

describe("professional document export", () => {
  const meta = {
    sector: "Elettricisti",
    profession: "Elettricista installatore",
    createdAt: new Date("2026-12-18T12:00:00.000Z"),
  };

  it("derives a readable title and safe filename", () => {
    expect(professionalDocumentTitle("# Rapporto d'intervento\nDettagli")).toBe("Rapporto d'intervento");
    expect(professionalDocumentFilename("Rapporto d'intervento — dicembre")).toBe("rapporto-d-intervento-dicembre");
    expect(professionalDocumentFilename("###")).toBe("documento-professionale");
    expect(professionalDocumentFilename("../../cartella/../Rapporto")).toBe("cartella-rapporto");
    expect(professionalDocumentFilename("  Città & sicurezza  ")).toBe("citta-sicurezza");
    const longName = professionalDocumentFilename("A".repeat(62) + " — dettagli");
    expect(longName).toHaveLength(62);
    expect(longName.endsWith("-")).toBe(false);
  });

  it("includes sector, profession, date and review notice in text export", () => {
    const output = buildProfessionalTextDocument("Lavorazione completata\nMateriali da verificare", meta);
    expect(output).toContain("Settore: Elettricisti");
    expect(output).toContain("Professione: Elettricista installatore");
    expect(output).toContain("18/12/2026");
    expect(output).toContain("Verificare dati, calcoli, norme");
    expect(output).toContain("Materiali da verificare");
  });

  it("escapes untrusted assistant content and metadata in printable HTML", () => {
    const output = buildProfessionalPrintHtml("<script>alert('x')</script>", {
      ...meta,
      sector: "<img src=x onerror=alert(1)>",
      title: "<Documento>",
    });
    expect(output).toContain("&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;");
    expect(output).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(output).toContain("&lt;Documento&gt;");
    expect(output).not.toContain("<script>alert");
    expect(output).toContain("@page{size:A4");
  });
});
