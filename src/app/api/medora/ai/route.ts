import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { decideMedoraAiTask } from "@/server/medora/ai-policy";
import { runMedoraAiTask } from "@/server/medora/ai-gateway";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store, max-age=0" };

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token) return NextResponse.json({ error: "Accesso richiesto." }, { status: 401, headers: noStore });

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) {
    return NextResponse.json({ error: "Account Sanità360 non ancora configurato." }, { status: 503, headers: noStore });
  }

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Richiesta non valida." }, { status: 400, headers: noStore });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Richiesta non valida." }, { status: 400, headers: noStore });
  }
  const input = body as Record<string, unknown>;
  if (typeof input.task !== "string" || typeof input.organizationId !== "string") {
    return NextResponse.json({ error: "Attività o studio non validi." }, { status: 400, headers: noStore });
  }

  const userClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) {
    return NextResponse.json({ error: "Sessione non valida." }, { status: 401, headers: noStore });
  }

  // The service-role client is used only server-side to read the membership
  // needed to construct the principal. It is never returned to the browser.
  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: "medora" },
  });
  const { data: memberships, error: membershipError } = await admin
    .from("memberships")
    .select("organization_id,user_subject,role,status")
    .eq("user_subject", userData.user.id);

  if (membershipError || !memberships) {
    return NextResponse.json({ error: "Impossibile verificare le autorizzazioni dello studio." }, { status: 503, headers: noStore });
  }

  const membershipRecords: MembershipRecord[] = memberships.map((item) => ({
    organizationId: item.organization_id,
    role: item.role,
    status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : "invited",
  }));
  const policy = decideMedoraAiTask(input.task);
  if (!policy.allowed) return NextResponse.json({ error: "Attività non consentita." }, { status: 400, headers: noStore });

  const context = await resolveMedoraRequestContext(
    { subject: userData.user.id },
    input.organizationId,
    policy.permission,
    { listForSubject: async () => membershipRecords },
  );
  if (!context.ok) {
    return NextResponse.json({ error: "Non hai i permessi per questo studio." }, { status: 403, headers: noStore });
  }

  const result = await runMedoraAiTask(context.principal, body, {
    NODE_ENV: process.env.NODE_ENV,
    MEDORA_AI_MODE: process.env.MEDORA_AI_MODE,
    MEDORA_AI_BASE_URL: process.env.MEDORA_AI_BASE_URL,
    MEDORA_AI_ALLOWED_HOSTS: process.env.MEDORA_AI_ALLOWED_HOSTS,
    MEDORA_AI_MODEL: process.env.MEDORA_AI_MODEL,
    MEDORA_AI_API_KEY: process.env.MEDORA_AI_API_KEY,
    MEDORA_AI_TIMEOUT_MS: process.env.MEDORA_AI_TIMEOUT_MS,
  });
  if (!result.ok) {
    const status = result.reason === "ai_not_configured" ? 503 :
      result.reason === "invalid_request" ? 400 :
      result.reason === "unauthenticated_or_unauthorized" ? 403 : 502;
    return NextResponse.json({ error: result.reason }, { status, headers: noStore });
  }
  return NextResponse.json({
    text: result.text,
    model: result.model,
    humanReviewRequired: true,
  }, { headers: noStore });
}
