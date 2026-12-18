import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd(), "src/app/api/medora");
const protectedRoutes = [
  "ai-budget/route.ts",
  "calendar/callback/route.ts",
  "calendar/connect/route.ts",
  "calendar/connections/route.ts",
  "privacy-notice/route.ts",
  "team-invitations/route.ts",
  "ai/route.ts",
  "audit/route.ts",
  "calendar/events/sync/route.ts",
  "calendar/sync/route.ts",
  "documents/route.ts",
  "documents/[documentId]/route.ts",
  "documents/[documentId]/text/route.ts",
  "practice-cases/route.ts",
  "practice-cases/[caseId]/route.ts",
  "professional-calendar/events/route.ts",
  "professional-crm/route.ts",
  "professional-quotes/route.ts",
  "qr-shares/route.ts",
  "qr-shares/revoke/route.ts",
  "qr-shares/versions/route.ts",
  "voice/transcribe/route.ts",
];

describe("department-scoped service-role API coverage", () => {
  it.each(protectedRoutes)("checks department authorization in %s", (relativePath) => {
    const source = readFileSync(join(root, relativePath), "utf8");
    expect(source).toContain("requireMedoraResourceDepartmentAccess");
    expect(source).toMatch(/(?:departmentAccess|documentAccess|access)\.allowed/);
  });
  it("checks the existing practice case department before allowing an update", () => {
    const source = readFileSync(join(root, "practice-cases/[caseId]/route.ts"), "utf8");
    expect(source).toContain("existingCase.document_id");
    expect(source).toContain("existingDepartmentAccess.allowed");
  });

  it("filters audit events by each event's department before returning them", () => {
    const source = readFileSync(join(root, "audit/route.ts"), "utf8");
    expect(source).toContain("event.department_id");
    expect(source).toContain("if (access.allowed) visibleEvents.push(event)");
    expect(source).toContain("department_id,metadata");
  });

  it("keeps organization-wide AI budget details behind the department boundary", () => {
    const source = readFileSync(join(root, "ai-budget/route.ts"), "utf8");
    expect(source).toContain("requireMedoraResourceDepartmentAccess");
    expect(source).toMatch(/if \(!(?:departmentAccess|documentAccess|access)\.allowed\)/);
  });

});
