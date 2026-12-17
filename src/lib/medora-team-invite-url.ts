export function buildTeamInviteRedirect(redirectUrl: string, token: string | null): string {
  const redirect = new URL(redirectUrl);
  if (!token) return redirect.toString();
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(token)) {
    throw new Error("Invalid team invitation token");
  }
  // Keep the bearer token in the URL fragment: it is not sent in HTTP requests or Referer headers.
  redirect.hash = new URLSearchParams({ teamInvite: token }).toString();
  return redirect.toString();
}

export function captureTeamInviteTokenFromHash(
  hash: string,
  store: (key: string, value: string) => void,
): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, "")).get("teamInvite");
  if (!token || !/^[A-Za-z0-9_-]{40,64}$/.test(token)) return null;
  store("sanita360.teamInviteToken", token);
  return token;
}
