"use client";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SAMUEL_AUTH_SUPABASE_URL || "https://cetoufgylarhsvjbmbxb.supabase.co";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SAMUEL_AUTH_SUPABASE_ANON_KEY || "sb_publishable_ZB8wJti6f9vNVNjd_j4YHg_mXt6fypP";

export type UsernameAuthAction = "register" | "login" | "recover";
export type UsernameAuthResult = {
  session: {
    access_token: string;
    refresh_token: string;
    expires_at?: number;
    expires_in?: number;
    user: { id: string; email?: string; [key: string]: unknown };
  };
  nickname: string;
  recovery_code?: string;
};

export async function usernameAuth(
  action: UsernameAuthAction,
  input: { nickname: string; password: string; recoveryCode?: string },
): Promise<UsernameAuthResult> {
  const response = await fetch(SUPABASE_URL + "/functions/v1/samuel-username-auth", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_KEY,
    },
    body: JSON.stringify({
      action,
      nickname: input.nickname,
      password: input.password,
      ...(input.recoveryCode ? { recovery_code: input.recoveryCode } : {}),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof data.error === "string" ? data.error : "Accesso non riuscito. Riprova.");
  }
  if (!data.session?.access_token || !data.session?.refresh_token || !data.session?.user?.id) {
    throw new Error("Il servizio di accesso ha restituito una sessione non valida. Riprova.");
  }
  return data as UsernameAuthResult;
}
