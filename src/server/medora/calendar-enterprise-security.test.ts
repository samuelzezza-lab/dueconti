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

  it("limits calendar synchronization to an authorized healthcare workspace and bounded provider calls", () => {
    const source = readFileSync(join(root, "sync/route.ts"), "utf8");
    expect(source).toContain("readBoundedJson(request, 2_048)");
    expect(source).toContain("isActiveMedoraAuthSession");
    expect(source).toContain("isHealthcareWorkPilotOrganization");
    expect(source).toContain("consumeMedoraRateLimit");
    expect(source).toContain('"professional_calendar_sync"');
    expect(source).toContain("AbortSignal.timeout(15000)");
    expect(source.match(/redirect: "error"/g)).toHaveLength(1);
    expect(source).toContain("readCalendarProviderJson(response, 256 * 1024)");
    expect(source).toContain("requireMedoraResourceDepartmentAccess");
  });


  it("bounds event synchronization and enforces department-scoped, privacy-safe event handling", () => {
    const source = readFileSync(join(root, "events/sync/route.ts"), "utf8");
    expect(source).toContain("requireMedoraResourceDepartmentAccess");
    expect(source).toContain('assigned_to,created_by,department_id');
    expect(source).toContain(".limit(501)");
    expect(source).toContain(".limit(2001)");
    expect(source).toContain(".limit(5001)");
    expect(source).toContain("length > 500");
    expect(source).toContain("length > 2000");
    expect(source).toContain("length > 5000");
    expect(source).not.toContain("appointment.appointment_type");
    expect(source).toContain("connectionStatusError");
  });

  it("does not return calendar credentials and scopes professional availability to the signed-in professional", () => {
    const source = readFileSync(join(root, "connections/route.ts"), "utf8");
    expect(source).not.toContain("credential_ciphertext");
    expect(source).toContain('.eq("professional_subject", auth.user.id)');
    expect(source).toContain('.limit(1000)');
    expect(source).toContain("requireMedoraMfaForOrganization");
    expect(source).toContain('rpc("disconnect_calendar_connection"');
  });

});