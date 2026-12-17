import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

const tasks = new Set([
  "practice_reimbursement_check",
  "practice_record_audit",
  "practice_prescription_check",
  "practice_fse_readiness",
  "practice_studio_status",
]);
const professions = new Set(["doctor", "physiotherapist", "nurse"]);
const statuses = new Set(["in_progress", "completed"]);

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

async function resolveContext(request: NextRequest, permission: "documents:read" | "documents:upload" | "documents:delete") {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8_192) return { response: fail("Accesso richiesto.", 401) } as const;

  const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(organizationId)) {
    return { response: fail("Seleziona uno studio valido.", 400) } as const;
  }

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return { response: fail("Account Sanità360 non configurato.", 503) } as const;

  const userClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return { response: fail("Sessione non valida.", 401) } as const;

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: "medora" },
  });
  const { data: memberships, error: membershipError } = await admin.from("memberships")
    .select("organization_id,user_subject,role,status")
    .eq("user_subject", userData.user.id);
  if (membershipError || !memberships) return { response: fail("Impossibile verificare lo studio.", 503) } as const;

  const records: MembershipRecord[] = memberships.map((item) => ({
    organizationId: item.organization_id,
    role: item.role,
    status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : "invited",
  }));
  const context = await resolveMedoraRequestContext(
    { subject: userData.user.id },
    organizationId,
    permission,
    { listForSubject: async () => records },
  );
  if (!context.ok) return { response: fail("Non hai i permessi per questa operazione nello studio selezionato.", 403) } as const;

  return { admin, subject: userData.user.id, organizationId: context.principal.organizationId } as const;
}

function parseCaseInput(input: unknown, organizationId: string) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const body = input as Record<string, unknown>;
  if (
    body.organizationId !== organizationId ||
    typeof body.task !== "string" || !tasks.has(body.task) ||
    typeof body.profession !== "string" || !professions.has(body.profession) ||
    typeof body.status !== "string" || !statuses.has(body.status) ||
    !Array.isArray(body.checkedItems) || body.checkedItems.length > 30 ||
    !body.checkedItems.every((item) => Number.isInteger(item) && (item as number) >= 0 && (item as number) <= 29) ||
    new Set(body.checkedItems).size !== body.checkedItems.length
  ) return null;

  const documentId = body.documentId === null || body.documentId === undefined || body.documentId === ""
    ? null
    : typeof body.documentId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.documentId)
      ? body.documentId
      : undefined;
  if (documentId === undefined) return null;

  return {
    organizationId,
    task: body.task,
    profession: body.profession,
    status: body.status,
    checkedItems: body.checkedItems as number[],
    documentId,
  };
}

function rpcError(error: { code?: string } | null) {
  if (error?.code === "42501") return fail("Non hai i permessi per questa pratica.", 403);
  if (error?.code === "22023") return fail("I dati della checklist o del documento collegato non sono validi.", 400);
  if (error?.code === "P0002") return fail("Pratica non trovata nello studio selezionato.", 404);
  return fail("Non è stato possibile salvare la pratica. Riprova.", 503);
}

export async function GET(request: NextRequest) {
  try {
    const context = await resolveContext(request, "documents:read");
    if ("response" in context) return context.response;
    const { data, error } = await context.admin.from("practice_cases")
      .select("id,task,profession,checked_items,status,document_id,created_at,updated_at,created_by")
      .eq("organization_id", context.organizationId)
      .order("updated_at", { ascending: false })
      .limit(100);
    if (error || !data) return fail("Impossibile caricare le pratiche salvate.", 503);
    return NextResponse.json({ cases: data }, { headers: noStore });
  } catch {
    return fail("Servizio temporaneamente non disponibile.", 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    const context = await resolveContext(request, "documents:upload");
    if ("response" in context) return context.response;
    const raw = await request.text();
    if (raw.length > 4_096) return fail("Richiesta troppo grande.", 413);
    let input: unknown;
    try { input = JSON.parse(raw); } catch { return fail("Richiesta non valida.", 400); }
    const parsed = parseCaseInput(input, context.organizationId);
    if (!parsed) return fail("Controlla attività, professione e stato della checklist.", 400);

    const { data, error } = await context.admin.rpc("save_practice_case", {
      p_case_id: null,
      p_organization_id: parsed.organizationId,
      p_actor_subject: context.subject,
      p_task: parsed.task,
      p_profession: parsed.profession,
      p_checked_items: parsed.checkedItems,
      p_status: parsed.status,
      p_document_id: parsed.documentId,
    });
    if (error || !Array.isArray(data) || data.length !== 1) return rpcError(error);
    return NextResponse.json({ case: data[0] }, { status: 201, headers: noStore });
  } catch {
    return fail("Servizio temporaneamente non disponibile.", 503);
  }
}
