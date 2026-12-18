import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { isWorkPilotSectorId, organizationSectorMatches, workPilotSectorIds } from "./sector-boundary";

describe("Sanità360 organization sector boundary", () => {
  it("accepts only configured workspace sectors", () => {
    for (const sector of ["health","finance","electric","plumbing","legal","construction","automotive","real_estate","logistics","hospitality","hr","other"]) {
      expect(isWorkPilotSectorId(sector)).toBe(true);
    }
    for (const sector of ["medical","healthcare","admin","",null,undefined,7]) {
      expect(isWorkPilotSectorId(sector)).toBe(false);
    }
  });
  it("exposes healthcare as the only selectable product sector", () => {
    const workspace = readFileSync(resolve(process.cwd(), "src/app/workspace.tsx"), "utf8");
    const start = workspace.indexOf("const sectors: Sector[] = [");
    const end = workspace.indexOf("\n];", start);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const uiIds = [...workspace.slice(start, end).matchAll(/\{ id:"([^"]+)", title:/g)].map((match) => match[1]);
    expect(uiIds).toEqual(["health"]);
    expect(workspace).not.toMatch(/title:"(?:Finanziario|Elettricisti|Idraulici|Legale|Edilizia|Automotive|Immobiliare|Logistica|Ospitalità|Risorse umane)/);
  });
  it("keeps persistent CRM, quote and professional calendar APIs aligned with supported sectors", () => {
    const apiRoot = resolve(process.cwd(), "src/app/api/medora");
    const professionalSectors = workPilotSectorIds.filter((sector) => sector !== "health");
    for (const relativePath of [
      "professional-crm/route.ts",
      "professional-quotes/route.ts",
      "professional-calendar/events/route.ts",
    ]) {
      const source = readFileSync(join(apiRoot, relativePath), "utf8");
      const match = source.match(/const sectors = \[([^\]]+)\] as const;/);
      expect(match, relativePath).not.toBeNull();
      const apiSectors = [...match![1].matchAll(/"([^"]+)"/g)].map((item) => item[1]);
      expect(apiSectors, relativePath).toEqual(professionalSectors);
    }
  });
  it("routes the healthcare agenda to its dedicated privacy-preserving calendar", () => {
    const workspace = readFileSync(resolve(process.cwd(), "src/app/workspace.tsx"), "utf8");
    expect(workspace).toContain('if(sectorId==="health"){setAgendaOpen(true);setCrmOpen(false);}');
    expect(workspace).toContain("<MedoraAgenda organizationId={organizationId}");
    expect(workspace).toContain('setAgendaOpen(returnToWork && savedSectorId === "health")');
  });
  it("requires the server-side organization sector to match the request", () => {
    expect(organizationSectorMatches("finance","finance")).toBe(true);
    expect(organizationSectorMatches("finance","health")).toBe(false);
    expect(organizationSectorMatches(null,"health")).toBe(false);
    expect(organizationSectorMatches("health","unknown")).toBe(false);
    expect(organizationSectorMatches("other",undefined)).toBe(false);
  });
});


describe("healthcare-only API sector enforcement", () => {
  const apiRoot = resolve(process.cwd(), "src/app/api/medora");

  it.each([
    "practice-cases/route.ts",
    "practice-cases/[caseId]/route.ts",
    "qr-shares/route.ts",
    "qr-shares/revoke/route.ts",
    "qr-shares/versions/route.ts",
    "departments/route.ts",
    "calendar/callback/route.ts",
  ])("rejects non-healthcare organizations in %s", (relativePath) => {
    const source = readFileSync(join(apiRoot, relativePath), "utf8");
    expect(source).toContain("isHealthcareWorkPilotOrganization");
  });
});


describe("organization-scoped APIs require an assigned server-side sector", () => {
  const apiRoot = resolve(process.cwd(), "src/app/api/medora");

  it.each([
    "ai-budget/route.ts",
    "audit/route.ts",
    "documents/route.ts",
    "documents/[documentId]/route.ts",
    "documents/[documentId]/text/route.ts",
    "professional-calendar/events/route.ts",
    "team-invitations/route.ts",
  ])("blocks unassigned organizations in %s", (relativePath) => {
    const source = readFileSync(join(apiRoot, relativePath), "utf8");
    expect(source).toContain("getWorkPilotOrganizationSector");
    expect(source).toMatch(/if\s*\(\s*!organizationSector\.ok(?:\s*\|\|[^)]*)?\s*\)/);
  });

  it("blocks non-healthcare organizations from reading extracted clinical documents", () => {
    const source = readFileSync(join(apiRoot, "documents/[documentId]/text/route.ts"), "utf8");
    expect(source).toContain('organizationSector.sectorId !== "health"');
  });
});
