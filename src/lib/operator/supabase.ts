"use client";

import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

// These are Supabase's browser-safe project URL and publishable key.
// Publishable keys are designed to be included in client-side applications;
// access is still enforced by Supabase Auth and Row Level Security.
const SUPABASE_URL = "https://cetoufgylarhsvjbmbxb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ZB8wJti6f9vNVNjd_j4YHg_mXt6fypP";

let client: SupabaseClient | null = null;
export function getOperatorSupabase() {
  const url = process.env.NEXT_PUBLIC_OPERATOR_SUPABASE_URL || SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_OPERATOR_SUPABASE_PUBLISHABLE_KEY || SUPABASE_PUBLISHABLE_KEY;
  if (!client) client = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  return client;
}
export type OperatorUser = User;
