import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd());

describe("department-aware audit trail", () => {
  it("filters audit reads through the resource department boundary", () => {
    const source = readFileSync(join(root, "src/app/api/medora/audit/route.ts"), "utf8");
    expect(source).toContain("requireMedoraResourceDepartmentAccess");
    expect(source).toContain("visibleEvents");
    expect(source).toContain("access.allowed");
  });

  it.each([
    ["src/app/api/medora/ai/route.ts", "department_id: auditDepartmentId"],
    ["src/app/api/medora/documents/[documentId]/route.ts", "department_id: document.department_id"],
    ["src/app/api/medora/documents/[documentId]/text/route.ts", "department_id: document.department_id"],
    ["src/app/api/medora/voice/transcribe/route.ts", "department_id: departmentId"],
    ["src/app/api/medora/documents/route.ts", "department_id: departmentId"],
  ])("retains department attribution for audit events in %s", (path, field) => {
    const source = readFileSync(join(root, path), "utf8");
    expect(source).toContain(field);
  });

  it("preserves department attribution in privileged database RPCs", () => {
    const source = readFileSync(join(root, "infra/medora/studio/migrations/0066_department_scoped_privileged_audit.sql"), "utf8");
    expect(source).toContain("organization_id, department_id, actor_subject");
    expect(source).toContain("v_share.department_id");
    expect(source).toContain("v_department_id");
    expect(source).toContain("v_share.created_by IS DISTINCT FROM p_actor_subject");
  });
});
