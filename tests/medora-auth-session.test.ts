import { describe, expect, it, vi } from "vitest";
import {
  extractVerifiedMedoraSessionId,
  isActiveMedoraAuthSession,
} from "../src/server/medora/auth-session";

const userId = "12121212-1212-4212-8212-121212121212";
const sessionId = "abababab-abab-4bab-8bab-abababababab";

function token(payload: Record<string, unknown>) {
  return [
    "header",
    Buffer.from(JSON.stringify(payload)).toString("base64url"),
    "signature",
  ].join(".");
}

describe("Sanità360 active Supabase session guard", () => {
  it("extracts only a UUID session_id bound to the verified user", () => {
    expect(extractVerifiedMedoraSessionId(token({ sub: userId, session_id: sessionId }), userId)).toBe(sessionId);
    expect(extractVerifiedMedoraSessionId(token({ sub: userId, session_id: "not-a-uuid" }), userId)).toBeNull();
    expect(extractVerifiedMedoraSessionId(token({ sub: "ffffffff-ffff-4fff-8fff-ffffffffffff", session_id: sessionId }), userId)).toBeNull();
    expect(extractVerifiedMedoraSessionId("not-a-jwt", userId)).toBeNull();
  });

  it("accepts only a positive server-side auth.sessions result", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
    const admin = { rpc } as never;
    await expect(isActiveMedoraAuthSession(admin, userId, token({ sub: userId, session_id: sessionId }))).resolves.toBe(true);
    expect(rpc).toHaveBeenCalledWith("is_active_auth_session", {
      p_user_id: userId,
      p_session_id: sessionId,
    });

    rpc.mockResolvedValueOnce({ data: false, error: null });
    await expect(isActiveMedoraAuthSession(admin, userId, token({ sub: userId, session_id: sessionId }))).resolves.toBe(false);

    rpc.mockResolvedValueOnce({ data: true, error: new Error("database unavailable") });
    await expect(isActiveMedoraAuthSession(admin, userId, token({ sub: userId, session_id: sessionId }))).resolves.toBe(false);
  });

  it("fails closed when the JWT has no session_id", async () => {
    const rpc = vi.fn();
    const admin = { rpc } as never;
    await expect(isActiveMedoraAuthSession(admin, userId, token({ sub: userId }))).resolves.toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("rejects malformed JWT payloads and invalid expected subjects", () => {
    expect(extractVerifiedMedoraSessionId("header.%%%bad%%% .signature", userId)).toBeNull();
    expect(extractVerifiedMedoraSessionId(token({ sub: userId, session_id: sessionId }), "not-a-uuid")).toBeNull();
    expect(extractVerifiedMedoraSessionId(token({ sub: userId, session_id: null }), userId)).toBeNull();
  });

});
