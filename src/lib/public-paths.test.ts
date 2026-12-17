import { describe, expect, it } from "vitest";
import { isPublicApiPath, isPublicRequestPath } from "./public-paths";

describe("Sanità360 middleware route allowlist", () => {
  it("allows reviewed authenticated API handlers to reach their own authorization checks", () => {
    const paths = [
      "/api/medora/calendar/callback",
      "/api/medora/calendar/connect",
      "/api/medora/calendar/connections",
      "/api/medora/calendar/events/sync",
      "/api/medora/calendar/sync",
      "/api/medora/documents",
      "/api/medora/documents/doc_123",
      "/api/medora/documents/doc_123/text",
      "/api/medora/practice-cases",
      "/api/medora/practice-cases/case_123",
      "/api/medora/privacy-notice",
      "/api/medora/qr-shares/versions",
      "/api/medora/team-invitations",
      "/api/medora/voice/transcribe",
      "/api/patient/qr/notice",
    ];

    for (const path of paths) {
      expect(isPublicApiPath(path), path).toBe(true);
      expect(isPublicRequestPath(path), path).toBe(true);
    }
  });

  it("does not expose unrelated legacy APIs or arbitrary Sanità360 paths", () => {
    for (const path of [
      "/api/assist",
      "/api/offers",
      "/api/medora/admin",
      "/api/medora/documents/doc_123/anything",
      "/api/medora/practice-cases/case_123/anything",
    ]) {
      expect(isPublicApiPath(path), path).toBe(false);
      expect(isPublicRequestPath(path), path).toBe(false);
    }
  });

  it("normalizes trailing slashes without widening access", () => {
    expect(isPublicApiPath("/api/medora/calendar/sync/")).toBe(true);
    expect(isPublicRequestPath("/privacy/")).toBe(true);
  });
});
