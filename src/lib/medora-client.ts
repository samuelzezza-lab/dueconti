import { createClient } from "@supabase/supabase-js";
import { captureTeamInviteTokenFromHash } from "@/lib/medora-team-invite-url";

// The publishable key is designed for browser use. It grants no elevated access;
// every Sanità360 database operation is protected by authenticated SQL functions.
const supabaseUrl =
  process.env.NEXT_PUBLIC_MEDORA_SUPABASE_URL ??
  "https://eivmktaoxyynjhhwmeri.supabase.co";
const publishableKey =
  process.env.NEXT_PUBLIC_MEDORA_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_pXaiDPRWkEzhrPpBvi30NQ_n0M34Joh";

// Supabase Auth clears the entire URL fragment after processing an email-confirmation
// callback. Preserve our one-time invite token synchronously before creating the client,
// whose initialization may consume that fragment before React effects run.
if (typeof window !== "undefined") {
  try {
    captureTeamInviteTokenFromHash(window.location.hash, (key, value) => {
      window.sessionStorage.setItem(key, value);
    });
  } catch {
    // The account screen can still recover the token from the fragment if storage is unavailable.
  }
}

export const medoraSupabase = createClient(supabaseUrl, publishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
