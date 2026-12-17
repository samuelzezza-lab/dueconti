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
