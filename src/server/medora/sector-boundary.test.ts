import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { isWorkPilotSectorId, organizationSectorMatches } from "./sector-boundary";

describe("WorkPilot organization sector boundary", () => {
  it("accepts only configured workspace sectors", () => {
    for (const sector of ["health","finance","electric","plumbing","legal","construction","automotive","other"]) {
      expect(isWorkPilotSectorId(sector)).toBe(true);
    }
    for (const sector of ["medical","healthcare","admin","",null,undefined,7]) {
      expect(isWorkPilotSectorId(sector)).toBe(false);
    }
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
