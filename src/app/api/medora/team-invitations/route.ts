import { createHash, randomBytes } from "node:crypto";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { readBoundedJson } from "@/server/medora/bounded-json";
import { teamInvitationExpiry } from "@/server/medora/invitation-policy";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { getWorkPilotOrganizationSector } from "@/server/medora/sector-boundary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

async function authorizeTeamManager(request: NextRequest, organizationId: string) {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token || token.length > 8_192) return fail("Accesso richiesto.", 401);

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return fail("Gestione collaboratori non configurata.", 503);

  const userClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user || !userData.user.email_confirmed_at) {
    return fail("Accedi con un account email verificato.", 401);
  }
  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: "medora" },
  });
  if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) return fail("Sessione revocata o non più attiva.", 401);
  const { data: memberships, error: membershipError } = await admin.from("memberships")
    .select("organization_id,user_subject,role,status").eq("user_subject", userData.user.id);
  if (membershipError || !memberships) return fail("Impossibile verificare i permessi dello studio.", 503);
  const records: MembershipRecord[] = memberships.map((item) => ({
    organizationId: item.organization_id,
    role: item.role,
    status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : "invited",
  }));
  const context = await resolveMedoraRequestContext(
    { subject: userData.user.id }, organizationId, "team:manage",
    { listForSubject: async () => records },
  );
  if (!context.ok) return fail("Non hai i permessi per gestire gli inviti di questo studio.", 403);
  const organizationSector = await getWorkPilotOrganizationSector(admin, context.principal.organizationId);
  if (!organizationSector.ok) return fail("Lo spazio non ha un settore assegnato.", 403);
  if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return fail("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403);
  const departmentAccess = await requireMedoraResourceDepartmentAccess(admin, context.principal.organizationId, null, userData.user.id);
  if (!departmentAccess.allowed) return fail("La gestione degli inviti è un’operazione dell’intera organizzazione: serve un amministratore.", 403);
  return { admin, subject: userData.user.id, role: context.principal.role } as const;
}

export async function GET(request: NextRequest) {
  try {
    const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(organizationId)) {
      return fail("Seleziona uno studio valido.", 400);
    }
    const context = await authorizeTeamManager(request, organizationId);
    if (context instanceof NextResponse) return context;
    const { data, error } = await context.admin.from("team_invitations")
      .select("id,email,role,created_at,expires_at,accepted_at,revoked_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) return fail("Impossibile leggere gli inviti dello studio.", 503);
    return NextResponse.json({ invitations: data ?? [] }, { headers: noStore });
  } catch {
    return fail("Servizio inviti temporaneamente non disponibile.", 503);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const parsed = await readBoundedJson(request, 2_048);
    if (!parsed.ok) return fail(parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", parsed.tooLarge ? 413 : 400);
    const body = parsed.value;
    const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
    const invitationId = typeof body.invitationId === "string" ? body.invitationId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(organizationId) ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(invitationId)) {
      return fail("Seleziona un invito valido.", 400);
    }
    const context = await authorizeTeamManager(request, organizationId);
    if (context instanceof NextResponse) return context;
    const { data: revoked, error: revokeError } = await context.admin.rpc("revoke_team_invitation", {
      p_organization_id: organizationId,
      p_invitation_id: invitationId,
      p_actor_subject: context.subject,
    });
    if (revokeError) return fail("Non è stato possibile revocare l'invito.", 503);
    if (!Array.isArray(revoked) || !revoked[0]?.invitation_id) {
      return fail("Invito non trovato, già utilizzato o già revocato.", 404);
    }
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch {
    return fail("Servizio inviti temporaneamente non disponibile.", 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    const header = request.headers.get("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!token || token.length > 8_192) return fail("Accesso richiesto.", 401);

    const url = process.env.MEDORA_SUPABASE_URL;
    const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
    const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anonKey || !serviceKey) return fail("Gestione collaboratori non configurata.", 503);

    const userClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData.user || !userData.user.email_confirmed_at) return fail("Accedi con un account email verificato.", 401);

    const parsed = await readBoundedJson(request, 4_096);
    if (!parsed.ok) return fail(parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", parsed.tooLarge ? 413 : 400);
    const body = parsed.value;
    const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const role = typeof body.role === "string" ? body.role : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(organizationId) ||
        email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !["admin", "professional", "assistant", "read_only"].includes(role)) {
      return fail("Controlla email, studio e ruolo selezionato.", 400);
    }
    if (email === userData.user.email?.toLowerCase()) return fail("Non puoi invitare il tuo stesso account.", 400);

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      db: { schema: "medora" },
    });
    if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) return fail("Sessione revocata o non più attiva.", 401);
    const { data: memberships, error: membershipError } = await admin.from("memberships")
      .select("organization_id,user_subject,role,status")
      .eq("user_subject", userData.user.id);
    if (membershipError || !memberships) return fail("Impossibile verificare i permessi dello studio.", 503);

    const records: MembershipRecord[] = memberships.map((item) => ({
      organizationId: item.organization_id,
      role: item.role,
      status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : "invited",
    }));
    const context = await resolveMedoraRequestContext(
      { subject: userData.user.id },
      organizationId,
      "team:manage",
      { listForSubject: async () => records },
    );
    if (!context.ok) return fail("Non hai i permessi per invitare collaboratori in questo studio.", 403);
    const organizationSector = await getWorkPilotOrganizationSector(admin, context.principal.organizationId);
    if (!organizationSector.ok) return fail("Lo spazio non ha un settore assegnato.", 403);
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return fail("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403);
    const departmentAccess = await requireMedoraResourceDepartmentAccess(admin, context.principal.organizationId, null, userData.user.id);
    if (!departmentAccess.allowed) return fail("La gestione degli inviti è un’operazione dell’intera organizzazione: serve un amministratore.", 403);
    if (role === "admin" && context.principal.role !== "owner") {
      return fail("Solo il proprietario può invitare un amministratore.", 403);
    }

    const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL;
    if (!configuredAppUrl && process.env.NODE_ENV === "production") {
      return fail("Dominio applicazione non configurato: inviti temporaneamente sospesi.", 503);
    }
    let appOrigin: URL;
    try {
      appOrigin = new URL(configuredAppUrl || request.nextUrl.origin);
    } catch {
      return fail("Dominio applicazione non configurato correttamente.", 503);
    }
    if (appOrigin.origin !== request.nextUrl.origin ||
        appOrigin.username || appOrigin.password ||
        (process.env.NODE_ENV === "production" && appOrigin.protocol !== "https:")) {
      return fail("Dominio applicazione non autorizzato per gli inviti.", 503);
    }
    const rawToken = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = teamInvitationExpiry();
    const { data: created, error: createError } = await admin.rpc("create_team_invitation", {
      p_organization_id: organizationId,
      p_email: email,
      p_role: role,
      p_token_sha256: tokenHash,
      p_actor_subject: userData.user.id,
      p_expires_at: expiresAt,
    });
    if (createError || !Array.isArray(created) || !created[0]?.invitation_id) {
      if (createError?.code === "23505") return fail("Esiste già un invito valido per questo indirizzo.", 409);
      if (createError?.code === "54000") return fail("Hai raggiunto il limite di inviti attivi o orari. Riprova più tardi.", 429);
      if (createError?.code === "42501") return fail("Non hai i permessi per creare questo invito.", 403);
      if (createError?.code === "22023") return fail("I dati dell'invito non sono validi.", 400);
      return fail("Non è stato possibile creare e registrare l'invito. Riprova.", 503);
    }

    const inviteUrl = new URL("/", appOrigin);
    // Keep the bearer token in the URL fragment: fragments are not sent in HTTP requests or Referer headers.
    inviteUrl.hash = new URLSearchParams({ teamInvite: rawToken }).toString();

    return NextResponse.json({
      invitationUrl: inviteUrl.toString(),
      expiresAt,
      message: "Invito creato. Condividi il link solo con la persona indicata: scade tra 7 giorni ed è utilizzabile una sola volta.",
    }, { status: 201, headers: noStore });
  } catch {
    return fail("Servizio inviti temporaneamente non disponibile.", 503);
  }
}
