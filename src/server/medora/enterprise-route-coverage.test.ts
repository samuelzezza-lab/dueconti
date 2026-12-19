import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

function collectRouteFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return collectRouteFiles(path);
    return entry.isFile() && entry.name === "route.ts" ? [path] : [];
  });
}

describe("enterprise API security coverage", () => {
  const apiRoot = resolve(process.cwd(), "src/app/api/medora");
  const routeFiles = collectRouteFiles(apiRoot);

  it("requires MFA assurance on every authenticated Medora route", () => {
    const authenticatedRoutes = routeFiles.filter((path) =>
      readFileSync(path, "utf8").includes("isActiveMedoraAuthSession"),
    );
    expect(authenticatedRoutes.length).toBeGreaterThan(0);
    for (const path of authenticatedRoutes) {
      const source = readFileSync(path, "utf8");
      expect(source, `${path} must verify organization MFA assurance`)
        .toContain("requireMedoraMfaForOrganization");
    }
  });

  it("returns an HTTP response rather than an internal context wrapper from invitation POST", () => {
    const source = readFileSync(join(apiRoot, "team-invitations/route.ts"), "utf8");
    const postHandler = source.slice(source.indexOf("export async function POST"));
    expect(postHandler).not.toMatch(/return\s+\{\s*response\s*:/);
  });

  it("requires a canonical production origin before creating team invitation links", () => {
    const source = readFileSync(join(apiRoot, "team-invitations/route.ts"), "utf8");
    expect(source).toContain('if (!configuredAppUrl && process.env.NODE_ENV === "production")');
    expect(source).toContain("new URL(configuredAppUrl || request.nextUrl.origin)");
    expect(source).toContain("appOrigin.origin !== request.nextUrl.origin");
  });

  it("keeps the OAuth callback bound to a one-time state and the initiating live session", () => {
    const callback = readFileSync(join(apiRoot, "calendar/callback/route.ts"), "utf8");
    expect(callback).toContain("calendar_oauth_states");
    expect(callback).toContain("consumed_at");
    expect(callback).toContain("auth_session_id");
    expect(callback).toContain('rpc("is_active_auth_session"');
    expect(callback).toContain("requireMedoraResourceDepartmentAccess");
  });
  it("requires a server-side sector boundary on every Medora API route", () => {
    for (const path of routeFiles) {
      const source = readFileSync(path, "utf8");
      expect(
        source,
        `${path} must verify the organization's assigned sector or be restricted to healthcare organizations`,
      ).toMatch(/getWorkPilotOrganizationSector|isHealthcareWorkPilotOrganization/);
    }
  });

});
