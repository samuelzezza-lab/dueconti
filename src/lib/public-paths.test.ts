import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { isPublicApiPath, isPublicRequestPath } from "./public-paths";

function discoverApiRoutes(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) return discoverApiRoutes(fullPath);
    if (entry.isFile() && entry.name === "route.ts") {
      const route = relative(join(process.cwd(), "src/app"), fullPath)
        .split(sep).join("/")
        .replace(/\/route\.ts$/, "")
        .replace(/\[(?:\.\.\.)?[^/]+\]/g, "route-param");
      return ["/" + route];
    }
    return [];
  });
}

describe("WorkPilot AI middleware route allowlist", () => {
  it("allows the public legal pages to load without redirecting to the homepage", () => {
    for (const path of ["/privacy", "/termini", "/cookie"]) {
      expect(isPublicRequestPath(path), path).toBe(true);
    }
  });

  it("allows the patient QR portal to load without redirecting to the homepage", () => {
    expect(isPublicRequestPath("/patient/qr")).toBe(true);
    expect(isPublicRequestPath("/patient/qr/")).toBe(true);
  });

  it("allows reviewed authenticated API handlers to reach their own authorization checks", () => {
    const paths = [
      "/api/medora/audit",
      "/api/medora/departments",
      "/api/medora/calendar/callback",
      "/api/medora/professional-calendar/events",
      "/api/medora/calendar/connect",
      "/api/medora/calendar/connections",
      "/api/medora/calendar/events/sync",
      "/api/medora/calendar/sync",
      "/api/medora/documents",
      "/api/medora/ai-budget",
      "/api/medora/professional-crm",
      "/api/medora/professional-quotes",
      "/api/medora/documents/doc_123",
      "/api/medora/documents/doc_123/text",
      "/api/medora/practice-cases",
      "/api/medora/practice-cases/case_123",
      "/api/medora/privacy-notice",
      "/api/medora/team-invitations",
      "/api/medora/voice/transcribe",
      "/api/patient/qr/notice",
    ];

    for (const path of paths) {
      expect(isPublicApiPath(path), path).toBe(true);
      expect(isPublicRequestPath(path), path).toBe(true);
    }
  });

  it("keeps every discovered API route explicitly classified", () => {
    const routes = discoverApiRoutes(join(process.cwd(), "src/app/api"));
    expect(routes.length).toBeGreaterThan(0);

    for (const route of routes) {
      const isLegacyRoute = route === "/api/assist" || route === "/api/offers" || route.startsWith("/api/medora/qr-shares");
      expect(isPublicApiPath(route), route).toBe(!isLegacyRoute);
    }
  });

  it("does not expose unrelated legacy APIs or arbitrary WorkPilot AI paths", () => {
    for (const path of [
      "/api/assist",
      "/api/offers",
      "/api/medora/admin",
      "/api/medora/professional-crm/admin",
      "/api/medora/professional-crm/route-param",
      "/api/medora/professional-quotes/export",
      "/api/medora/professional-calendar/events/extra",
      "/api/medora/documents/doc_123/anything",
      "/api/medora/practice-cases/case_123/anything",
    ]) {
      expect(isPublicApiPath(path), path).toBe(false);
      expect(isPublicRequestPath(path), path).toBe(false);
    }
  });

  it("normalizes trailing slashes without widening access", () => {
    expect(isPublicApiPath("/api/medora/calendar/sync/")).toBe(true);
    expect(isPublicApiPath("/api/medora/professional-crm/")).toBe(true);
    expect(isPublicRequestPath("/privacy/")).toBe(true);
  });
});
