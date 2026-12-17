import { describe, expect, it } from "vitest";
import {
  isTeamInvitationRateLimited,
  TEAM_INVITATION_MAX_PENDING,
  TEAM_INVITATION_MAX_PER_CREATOR_PER_HOUR,
  TEAM_INVITATION_TTL_MS,
  teamInvitationExpiry,
} from "../src/server/medora/invitation-policy";

describe("Sanità360 collaborator invitation limits", () => {
  it("allows fewer than ten invitations per actor per hour and blocks the threshold", () => {
    expect(TEAM_INVITATION_MAX_PER_CREATOR_PER_HOUR).toBe(10);
    expect(isTeamInvitationRateLimited(0)).toBe(false);
    expect(isTeamInvitationRateLimited(9)).toBe(false);
    expect(isTeamInvitationRateLimited(10)).toBe(true);
    expect(isTeamInvitationRateLimited(11)).toBe(true);
    expect(isTeamInvitationRateLimited(null)).toBe(false);
  });

  it("keeps a bounded number of pending invitations per studio", () => {
    expect(TEAM_INVITATION_MAX_PENDING).toBe(25);
  });

  it("expires invitations after seven days from the supplied clock", () => {
    const now = Date.UTC(2026, 11, 17, 12, 0, 0);
    expect(TEAM_INVITATION_TTL_MS).toBe(7 * 24 * 60 * 60 * 1000);
    expect(teamInvitationExpiry(now)).toBe(new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString());
  });
});
