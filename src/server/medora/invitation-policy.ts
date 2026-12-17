export const TEAM_INVITATION_MAX_PENDING = 25;
export const TEAM_INVITATION_MAX_PER_CREATOR_PER_HOUR = 10;
export const TEAM_INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function isTeamInvitationRateLimited(count: number | null): boolean {
  return count !== null && count >= TEAM_INVITATION_MAX_PER_CREATOR_PER_HOUR;
}

export function teamInvitationExpiry(now = Date.now()): string {
  return new Date(now + TEAM_INVITATION_TTL_MS).toISOString();
}
