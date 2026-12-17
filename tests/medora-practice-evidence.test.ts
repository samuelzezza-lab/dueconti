import { describe, expect, it } from "vitest";
import { buildTaskPrompt } from "../src/server/medora/ai-gateway";
import { formatOfficialPracticeSources, getOfficialPracticeSources } from "../src/server/medora/official-practice-sources";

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
    expect(prompt).toContain("non calcolare scadenze");
    expect(prompt).toContain("Non dichiarare che il documento sia pronto per l'invio");
  });

  it("attaches institutional FSE navigation sources without presenting them as verified rules", () => {
    const sources = getOfficialPracticeSources("practice_fse_readiness");
    expect(sources.length).toBeGreaterThanOrEqual(5);
    expect(sources.some((source) => source.id === "fse-decree-2025-11-11" && source.officialIdentifier?.includes("25A06570"))).toBe(true);
    expect(sources.some((source) => source.id === "fse-amendment-2024-12-30" && source.amends?.includes("fse-decree-2023-09-07"))).toBe(true);
    expect(sources.every((source) => source.url.startsWith("https://"))).toBe(true);
    expect(sources.every((source) => source.checkedAt === "2026-12-17")).toBe(true);
    expect(formatOfficialPracticeSources("practice_fse_readiness")).toContain("non è un feed automatico");
    expect(formatOfficialPracticeSources("practice_fse_readiness")).toContain("decorrenza: verificare sul testo ufficiale");
    expect(formatOfficialPracticeSources("practice_fse_readiness")).not.toContain("decorrenza: 2023-10-24");
    expect(formatOfficialPracticeSources("practice_reimbursement_check")).toBe("");
  });

  it("adds the source index to FSE prompts but forbids deriving requirements from it", () => {
    const prompt = buildTaskPrompt("practice_fse_readiness", "Documento: referto.");
    expect(prompt).toContain("Ministero della Salute");
    expect(prompt).toContain("Agenzia per l'Italia Digitale");
    expect(prompt).toContain("25A06570");
    expect(prompt).toContain("25A00808");
    expect(prompt).toContain("Non ricostruire il testo coordinato per supposizione");
    expect(prompt).toContain("Non dedurre requisiti, scadenze, obblighi o conformità dai metadati");
    expect(prompt).toContain("allegare il testo ufficiale vigente e gli eventuali allegati/regole regionali pertinenti");
  });

  it("keeps prescription checks administrative and non-clinical", () => {
    const prompt = buildTaskPrompt("practice_prescription_check", "Ricetta allegata.");
    expect(prompt).toContain("Non decidere appropriatezza clinica");
    expect(prompt).toContain("da verifica manuale");
  });
});
