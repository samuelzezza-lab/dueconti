import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd());

describe("department tenant MFA activation gate", () => {
  it("adds a default-off organization MFA flag and requires it for department scope", () => {
    const migration = readFileSync(join(root, "infra/medora/studio/migrations/0065_enterprise_mfa_requirement.sql"), "utf8");
    expect(migration).toContain("mfa_required boolean NOT NULL DEFAULT false");
    expect(migration).toContain("access_scope <> 'department' OR mfa_required = true");
    expect(migration).toContain("SET mfa_required = true");
  });

  it("tests the database constraint against disabling MFA", () => {
    const sql = readFileSync(join(root, "infra/medora/studio/tests/enterprise-department-isolation.sql"), "utf8");
    expect(sql).toContain("department_mfa_guard");
    expect(sql).toContain("SET mfa_required = false");
    expect(sql).toContain("WHEN check_violation");
  });
});
