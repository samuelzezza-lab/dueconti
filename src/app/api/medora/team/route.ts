import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { canAssignMedoraRole, type MedoraRole } from "@/server/medora/authorization";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

const uuid = z.string().uuid();
const roleSchema = z.enum(["admin", "professional", "assistant", "read_only"]);
const inviteSchema = z.object({
  organizationId: uuid,
  email: z.string().trim().email().max(254),
  role: roleSchema,
}).strict();
const memberSchema = z.object({
  organizationId: uuid,
  subject: uuid,
  role: roleSchema,
}).strict();
const removeSchema = z.object({
  organizationId: uuid,
  subject: uuid,
}).strict();

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

async function readJson(request: NextRequest): Promise<unknown> {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8_192) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return null;
  }
}

async function getContext(request: NextRequest, organizationId: string, permission: "team:read" | "team:manage") {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!token || token.length > 8_192) return { ok: false as const, response: error("Accesso richiesto.", 401) };
  if (!url || !anonKey || !serviceKey) return { ok: false as const, response: error("Gestione studio non ancora configurata.", 503) };

  const userClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return { ok: false as const, response: error("Sessione non valida.", 401) };

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: "medora" },
  });
  const { data: memberships, error: membershipError } = await admin
    .from("memberships")
    .select("organization_id,user_subject,role,status")
    .eq("user_subject", userData.user.id);
  if (membershipError || !memberships) return { ok: false as const, response: error("Impossibile verificare i ruoli dello studio.", 503) };

  const records: MembershipRecord[] = memberships.map((item) => ({
    organizationId: item.organization_id,
    role: item.role as MedoraRole,
    status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : item.status === "removed" ? "removed" : "invited",
  }));
  const context = await resolveMedoraRequestContext(
    { subject: userData.user.id },
    organizationId,
    permission,
    { listForSubject: async () => records },
  );
  if (!context.ok) {
    const status = context.reason === "unauthenticated" ? 401 : 403;
    return { ok: false as const, response: error("Non hai i permessi per gestire i collaboratori di questo studio.", status) };
  }
  return { ok: true as const, admin, user: userData.user, principal: context.principal };
}

async function findAuthUserByEmail(admin: ReturnType<typeof createClient>, email: string) {
  for (let page = 1; page <= 20; page += 1) {
    const { data, error: listError } = await admin.auth.admin.listUsers({ page, perPage: 1_000 });
    if (listError) throw listError;
    const match = data.users.find((item) => item.email?.toLowerCase() === email);
    if (match) return match;
    if (data.users.length < 1_000) return null;
  }
  throw new Error("Directory utenti troppo grande per la ricerca sicura.");
}

export async function GET(request: NextRequest) {
  const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
  if (!uuid.safeParse(organizationId).success) return error("Studio non valido.", 400);
  const context = await getContext(request, organizationId, "team:read");
  if (!context.ok) return context.response;

  const { data: rows, error: listError } = await context.admin
    .from("memberships")
    .select("user_subject,role,status,created_at")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: true })
    .limit(100);
  if (listError || !rows) return error("Non è stato possibile leggere i collaboratori.", 503);

  const members = await Promise.all(rows.map(async (row) => {
    const { data } = await context.admin.auth.admin.getUserById(row.user_subject);
    return {
      subject: row.user_subject,
      email: data.user?.email ?? "Account non disponibile",
      role: row.role,
      status: row.status,
      createdAt: row.created_at,
    };
  }));
  return NextResponse.json({ members }, { headers: noStore });
}

export async function POST(request: NextRequest) {
  const input = inviteSchema.safeParse(await readJson(request));
  if (!input.success) return error("Inserisci un indirizzo email valido e un ruolo.", 400);
  const context = await getContext(request, input.data.organizationId, "team:manage");
  if (!context.ok) return context.response;
  if (!canAssignMedoraRole(context.principal.role, input.data.role)) return error("Non puoi assegnare questo ruolo.", 403);

  const { count: memberCount, error: countError } = await context.admin
    .from("memberships")
    .select("user_subject", { count: "exact", head: true })
    .eq("organization_id", input.data.organizationId);
  if (countError) return error("Non è stato possibile verificare il numero di collaboratori.", 503);
  if ((memberCount ?? 0) >= 100) return error("Questo studio ha raggiunto il limite di 100 collaboratori.", 409);

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1_000).toISOString();
  const { count: recentInvites, error: rateError } = await context.admin
    .from("audit_events")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", input.data.organizationId)
    .eq("action", "team_member_added")
    .gte("created_at", oneHourAgo);
  if (rateError) return error("Non è stato possibile verificare il limite inviti.", 503);
  if ((recentInvites ?? 0) >= 10) return error("Limite raggiunto: puoi aggiungere al massimo 10 collaboratori ogni ora.", 429);

  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  let redirectTo: string;
  try {
    const parsed = new URL(appUrl ?? "");
    const localDevelopment = process.env.NODE_ENV !== "production" && parsed.hostname === "localhost";
    if ((parsed.protocol !== "https:" && !localDevelopment) || parsed.username || parsed.password) throw new Error("invalid");
    redirectTo = new URL("/?account=confirm", parsed.origin).toString();
  } catch {
    return error("Indirizzo pubblico dello studio non configurato.", 503);
  }

  const email = input.data.email.toLowerCase();
  const { data: invited, error: inviteError } = await context.admin.auth.admin.inviteUserByEmail(email, { redirectTo });
  let invitedUser = invited.user;
  let emailSent = !inviteError;
  if (inviteError) {
    if (!/already registered|already exists|user already/i.test(inviteError.message)) {
      return error("Non è stato possibile inviare l'invito. Verifica la configurazione email di Supabase.", 503);
    }
    try {
      invitedUser = await findAuthUserByEmail(context.admin, email);
    } catch {
      return error("Non è stato possibile verificare l'account del collaboratore.", 503);
    }
    if (!invitedUser) return error("Account già registrato ma non individuabile. Contatta il supporto dello studio.", 409);
  }
  if (!invitedUser) return error("Supabase non ha restituito l'account invitato.", 503);

  const { data: existing, error: existingError } = await context.admin
    .from("memberships")
    .select("status")
    .eq("organization_id", input.data.organizationId)
    .eq("user_subject", invitedUser.id)
    .maybeSingle();
  if (existingError) return error("Non è stato possibile verificare il collaboratore.", 503);
  if (existing?.status === "active") return error("Questo collaboratore fa già parte dello studio.", 409);

  const { error: saveError } = existing
    ? await context.admin.from("memberships").update({ role: input.data.role, status: "active" })
        .eq("organization_id", input.data.organizationId).eq("user_subject", invitedUser.id)
    : await context.admin.from("memberships").insert({
        organization_id: input.data.organizationId,
        user_subject: invitedUser.id,
        role: input.data.role,
        status: "active",
      });
  if (saveError) return error("Invito inviato, ma non è stato possibile attivare l'accesso. Controlla il registro dello studio.", 503);

  const { error: auditError } = await context.admin.from("audit_events").insert({
    organization_id: input.data.organizationId,
    actor_subject: context.user.id,
    action: "team_member_added",
    resource_type: "membership",
    resource_id: invitedUser.id,
    metadata: { role: input.data.role, invitation_email_sent: emailSent },
  });
  if (auditError) return error("Accesso aggiunto, ma il registro di sicurezza non è disponibile. Contatta il proprietario.", 503);

  return NextResponse.json({
    ok: true,
    emailSent,
    member: { subject: invitedUser.id, email, role: input.data.role, status: "active" },
  }, { status: 201, headers: noStore });
}

export async function PATCH(request: NextRequest) {
  const input = memberSchema.safeParse(await readJson(request));
  if (!input.success) return error("Collaboratore o ruolo non validi.", 400);
  const context = await getContext(request, input.data.organizationId, "team:manage");
  if (!context.ok) return context.response;
  if (!canAssignMedoraRole(context.principal.role, input.data.role)) return error("Non puoi assegnare questo ruolo.", 403);

  const { data: target, error: targetError } = await context.admin
    .from("memberships")
    .select("role,status")
    .eq("organization_id", input.data.organizationId)
    .eq("user_subject", input.data.subject)
    .maybeSingle();
  if (targetError || !target) return error("Collaboratore non trovato.", 404);
  if (target.role === "owner") return error("Il proprietario non può essere modificato da questa schermata.", 409);

  const { error: updateError } = await context.admin
    .from("memberships")
    .update({ role: input.data.role })
    .eq("organization_id", input.data.organizationId)
    .eq("user_subject", input.data.subject);
  if (updateError) return error("Non è stato possibile aggiornare il ruolo.", 503);

  const { error: auditError } = await context.admin.from("audit_events").insert({
    organization_id: input.data.organizationId,
    actor_subject: context.user.id,
    action: "team_member_role_updated",
    resource_type: "membership",
    resource_id: input.data.subject,
    metadata: { previous_role: target.role, new_role: input.data.role },
  });
  if (auditError) return error("Ruolo aggiornato, ma il registro di sicurezza non è disponibile.", 503);
  return NextResponse.json({ ok: true }, { headers: noStore });
}

export async function DELETE(request: NextRequest) {
  const input = removeSchema.safeParse(await readJson(request));
  if (!input.success) return error("Collaboratore non valido.", 400);
  const context = await getContext(request, input.data.organizationId, "team:manage");
  if (!context.ok) return context.response;
  if (context.principal.role !== "owner") return error("Solo il proprietario può rimuovere collaboratori.", 403);

  const { data: target, error: targetError } = await context.admin
    .from("memberships")
    .select("role")
    .eq("organization_id", input.data.organizationId)
    .eq("user_subject", input.data.subject)
    .maybeSingle();
  if (targetError || !target) return error("Collaboratore non trovato.", 404);
  if (target.role === "owner") return error("Trasferisci prima la proprietà dello studio.", 409);

  const { error: deleteError } = await context.admin
    .from("memberships")
    .delete()
    .eq("organization_id", input.data.organizationId)
    .eq("user_subject", input.data.subject);
  if (deleteError) return error("Non è stato possibile rimuovere il collaboratore.", 503);

  const { error: auditError } = await context.admin.from("audit_events").insert({
    organization_id: input.data.organizationId,
    actor_subject: context.user.id,
    action: "team_member_removed",
    resource_type: "membership",
    resource_id: input.data.subject,
    metadata: { previous_role: target.role },
  });
  if (auditError) return error("Collaboratore rimosso, ma il registro di sicurezza non è disponibile.", 503);
  return NextResponse.json({ ok: true }, { headers: noStore });
}
