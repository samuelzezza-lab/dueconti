import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd(), "src/app/api/medora");


function discoverRouteFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = join(directory, entry.name);
    if (entry.isDirectory()) return discoverRouteFiles(absolute);
    return entry.isFile() && entry.name === "route.ts" ? [absolute] : [];
  });
}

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
  "patient-pdf/route.ts",
  "practice-cases/route.ts",
  "practice-cases/[caseId]/route.ts",
  "professional-calendar/events/route.ts",
  "professional-crm/route.ts",
  "professional-quotes/route.ts",
  "voice/transcribe/route.ts",
];

describe("department-scoped service-role API coverage", () => {
  it.each(protectedRoutes)("checks department authorization in %s", (relativePath) => {
    const source = readFileSync(join(root, relativePath), "utf8");
    expect(source).toContain("requireMedoraResourceDepartmentAccess");
    expect(source).toMatch(/(?:departmentAccess|documentAccess|access|department)\.allowed/);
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


describe("complete Medora privileged API inventory", () => {
  it("requires every Medora API route to have an explicit department boundary or admin-only department management", () => {
    const allDiscovered = discoverRouteFiles(root)
      .map((absolute) => absolute.slice(root.length + 1).replace(/\\\\/g, "/"))
      .sort();
    const retiredQrRoutes = allDiscovered.filter((path) => path.startsWith("qr-shares/"));
    const discovered = allDiscovered.filter((path) => !path.startsWith("qr-shares/"));
    const expected = [...protectedRoutes, "departments/route.ts"].sort();
    expect(discovered).toEqual(expected);
    expect(retiredQrRoutes.sort()).toEqual([
      "qr-shares/revoke/route.ts",
      "qr-shares/route.ts",
      "qr-shares/versions/route.ts",
    ].sort()); 
    for (const relativePath of retiredQrRoutes) {
      const source = readFileSync(join(root, relativePath), "utf8");
      expect(source, relativePath).toContain("status: 410");
    }

    for (const relativePath of protectedRoutes) {
      const source = readFileSync(join(root, relativePath), "utf8");
      expect(source, relativePath).toContain("requireMedoraResourceDepartmentAccess");
      expect(source, relativePath).toContain(".allowed");
    }

    const departmentAdminRoute = readFileSync(join(root, "departments/route.ts"), "utf8");
    expect(departmentAdminRoute).toContain('"departments:manage"');
    expect(departmentAdminRoute).toContain('"departments:read"');
    expect(departmentAdminRoute).toContain("requireMedoraMfaForOrganization");
    expect(departmentAdminRoute).toContain('rpc("create_organization_unit"');
    expect(departmentAdminRoute).toContain('rpc(rpc');
  });
});
