import { createClient } from "@supabase/supabase-js";

// The publishable key is designed for browser use. It grants no elevated access;
// every Sanità360 database operation is protected by authenticated SQL functions.
const supabaseUrl =
  process.env.NEXT_PUBLIC_MEDORA_SUPABASE_URL ??
  "https://eivmktaoxyynjhhwmeri.supabase.co";
const publishableKey =
  process.env.NEXT_PUBLIC_MEDORA_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_pXaiDPRWkEzhrPpBvi30NQ_n0M34Joh";

export const medoraSupabase = createClient(supabaseUrl, publishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
