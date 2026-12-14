"use client";

import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;
export function getOperatorSupabase() {
  const url = process.env.NEXT_PUBLIC_OPERATOR_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_OPERATOR_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  if (!client) client = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  return client;
}
export type OperatorUser = User;
