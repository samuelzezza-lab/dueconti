import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd(), "src/app/api/medora/calendar");

describe("enterprise calendar security contract", () => {
  it.each(["connect/route.ts", "connections/route.ts", "events/sync/route.ts", "sync/route.ts"])(
    "requires MFA for %s",
    (path) => {
      const source = readFileSync(join(root, path), "utf8");
      expect(source).toContain("requireMedoraMfaForOrganization");
    },
  );

  it("consumes OAuth state once and rechecks the initiating live session", () => {
    const source = readFileSync(join(root, "callback/route.ts"), "utf8");
    expect(source).toContain("hashCalendarState(state)");
    expect(source).toContain(".is(\"consumed_at\", null)");
    expect(source).toContain(".gt(\"expires_at\",");
    expect(source).toContain("auth_session_id");
    expect(source).toContain('rpc("is_active_auth_session"');
    expect(source).toContain("encryptCalendarSecret(payload)");
    expect(source).toContain("requireMedoraResourceDepartmentAccess");
  });
});
