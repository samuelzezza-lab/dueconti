import { describe, expect, it } from "vitest";
import { buildTeamInviteRedirect } from "../src/lib/medora-team-invite-url";

describe("Sanità360 invitation redirect", () => {
  const token = "A".repeat(43);

  it("keeps the one-time token in the URL fragment, never in the query", () => {
    const result = new URL(buildTeamInviteRedirect("https://sanita360.example/?account=confirm", token));
    expect(result.searchParams.has("teamInvite")).toBe(false);
    expect(new URLSearchParams(result.hash.slice(1)).get("teamInvite")).toBe(token);
  });

  it("preserves the confirmation query without exposing the token", () => {
    const result = new URL(buildTeamInviteRedirect("https://sanita360.example/?account=confirm", token));
    expect(result.searchParams.get("account")).toBe("confirm");
  });

  it("rejects malformed bearer tokens", () => {
    expect(() => buildTeamInviteRedirect("https://sanita360.example/", "bad-token")).toThrow();
  });

  it("does not add an empty token to a normal signup redirect", () => {
    const result = new URL(buildTeamInviteRedirect("https://sanita360.example/?account=confirm", null));
    expect(result.hash).toBe("");
  });
});
