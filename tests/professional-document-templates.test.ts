import { describe, expect, it } from "vitest";
import {
  buildProfessionalDraftPrompt,
  buildProfessionalDraftText,
  getProfessionalTemplates,
} from "../src/lib/professional-document-templates";

describe("sector-specific professional document templates", () => {
  it("provides distinct document types for every supported sector", () => {
    for (const sector of ["health", "finance", "electric", "plumbing", "legal", "construction", "automotive", "real_estate", "logistics", "hospitality", "hr", "other"]) {
      expect(getProfessionalTemplates(sector).length).toBeGreaterThanOrEqual(3);
    }
    expect(getProfessionalTemplates("health").map((item) => item.label)).toContain("Comunicazione al paziente");
    expect(getProfessionalTemplates("electric").map((item) => item.label)).toContain("Rapporto di intervento");
    expect(getProfessionalTemplates("automotive").map((item) => item.label)).toContain("Scheda veicolo");
  });

  it("provides dedicated templates and guardrails for real estate, logistics, hospitality and HR", () => {
    expect(getProfessionalTemplates("real_estate").map((item) => item.label)).toContain("Scheda immobile");
    expect(getProfessionalTemplates("logistics").map((item) => item.label)).toContain("Rapporto spedizione");
    expect(getProfessionalTemplates("hospitality").map((item) => item.label)).toContain("Scheda menu e ingredienti");
    expect(getProfessionalTemplates("hr").map((item) => item.label)).toContain("Bozza annuncio di lavoro");
    const hrPrompt = buildProfessionalDraftPrompt({
      sector: "Risorse umane",
      profession: "Responsabile HR",
      template: getProfessionalTemplates("hr").find((item) => item.id === "job-posting")!,
      values: {},
    });
    expect(hrPrompt).toContain("Non attestare conformità, sicurezza");
    expect(hrPrompt).toContain("BOZZA") ;
  });

  it("builds an AI prompt with sector, profession, template and missing-field safeguards", () => {
    const template = getProfessionalTemplates("electric").find((item) => item.id === "work-report")!;
    const prompt = buildProfessionalDraftPrompt({
      sector: "Elettricisti",
      profession: "Elettricista installatore",
      template,
      values: { context: "Verifica richiesta dal cliente", activities: "Controllo visivo riferito" },
    });
    expect(prompt).toContain("Settore: Elettricisti");
    expect(prompt).toContain("Professione: Elettricista installatore");
    expect(prompt).toContain("Non fornito");
    expect(prompt).toContain("Non attestare conformità, sicurezza");
    expect(prompt).toContain("Da verificare prima dell'utilizzo");
  });

  it("creates a local draft without inventing omitted values", () => {
    const template = getProfessionalTemplates("finance").find((item) => item.id === "accounting-summary")!;
    const draft = buildProfessionalDraftText({
      sector: "Finanziario e contabile",
      profession: "Commercialista",
      template,
      values: { context: "Riepilogo movimenti Q4" },
    });
    expect(draft).toContain("Contesto e richiesta: Riepilogo movimenti Q4");
    expect(draft).toContain("Cliente / destinatario: Non fornito");
    expect(draft).toContain("BOZZA NON VALIDATA");
  });

  it("falls back safely for an unknown sector", () => {
    expect(getProfessionalTemplates("unknown").map((item) => item.id)).toEqual(
      getProfessionalTemplates("other").map((item) => item.id),
    );
  });
});
