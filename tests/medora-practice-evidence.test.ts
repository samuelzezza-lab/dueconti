import { describe, expect, it } from "vitest";
import { buildTaskPrompt } from "../src/server/medora/ai-gateway";

describe("Sanità360 evidence-based practice checks", () => {
  it("requires source transparency and forbids claims of live verification", () => {
    const prompt = buildTaskPrompt("practice_reimbursement_check", "Fondo indicato: esempio.");
    expect(prompt).toContain("Non dichiarare di aver consultato internet");
    expect(prompt).toContain("fonte ufficiale non fornita");
    expect(prompt).toContain("Non inventare URL, articoli, scadenze");
  });

  it("does not assume reimbursement requirements for Fondo Est or other funds", () => {
    const prompt = buildTaskPrompt("practice_reimbursement_check", "Fondo Est; prestazione: fisioterapia.");
    expect(prompt).toContain("Non presumere regole per Fondo Est o altri fondi");
    expect(prompt).toContain("non garantire mai il rimborso");
  });

  it("does not claim a universal FSE deadline or obligation", () => {
    const prompt = buildTaskPrompt("practice_fse_readiness", "Documento: referto.");
    expect(prompt).toContain("Non affermare che un soggetto o documento sia obbligato all'invio");
    expect(prompt).toContain("Non calcolare scadenze");
    expect(prompt).toContain("Non dichiarare che il documento sia pronto per l'invio");
  });

  it("keeps prescription checks administrative and non-clinical", () => {
    const prompt = buildTaskPrompt("practice_prescription_check", "Ricetta allegata.");
    expect(prompt).toContain("Non decidere appropriatezza clinica");
    expect(prompt).toContain("da verifica manuale");
  });
});
