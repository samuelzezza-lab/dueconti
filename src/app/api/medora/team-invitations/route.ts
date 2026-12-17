import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { isTeamInvitationRateLimited, TEAM_INVITATION_MAX_PENDING, teamInvitationExpiry } from "@/server/medora/invitation-policy";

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
  if (!token || token.length > 8_192) return { response: fail("Accesso richiesto.", 401) } as const;

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return { response: fail("Gestione collaboratori non configurata.", 503) } as const;

  const userClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user || !userData.user.email_confirmed_at) {
    return { response: fail("Accedi con un account email verificato.", 401) } as const;
  }
  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: "medora" },
  });
  if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) return { response: fail("Sessione revocata o non più attiva.", 401) } as const;
  const { data: memberships, error: membershipError } = await admin.from("memberships")
    .select("organization_id,user_subject,role,status").eq("user_subject", userData.user.id);
  if (membershipError || !memberships) return { response: fail("Impossibile verificare i permessi dello studio.", 503) } as const;
  const records: MembershipRecord[] = memberships.map((item) => ({
    organizationId: item.organization_id,
    role: item.role,
    status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : "invited",
  }));
  const context = await resolveMedoraRequestContext(
    { subject: userData.user.id }, organizationId, "team:manage",
    { listForSubject: async () => records },
  );
  if (!context.ok) return { response: fail("Non hai i permessi per gestire gli inviti di questo studio.", 403) } as const;
  return { admin, subject: userData.user.id, role: context.principal.role } as const;
}

export async function GET(request: NextRequest) {
  try {
    const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(organizationId)) {
      return fail("Seleziona uno studio valido.", 400);
    }
    const context = await authorizeTeamManager(request, organizationId);
    if ("response" in context) return context.response;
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
    const raw = await request.text();
    if (raw.length > 2_048) return fail("Richiesta troppo grande.", 413);
    let input: unknown;
    try { input = JSON.parse(raw); } catch { return fail("Richiesta non valida.", 400); }
    if (!input || typeof input !== "object" || Array.isArray(input)) return fail("Richiesta non valida.", 400);
    const body = input as Record<string, unknown>;
    const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
    const invitationId = typeof body.invitationId === "string" ? body.invitationId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(organizationId) ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(invitationId)) {
      return fail("Seleziona un invito valido.", 400);
    }
    const context = await authorizeTeamManager(request, organizationId);
    if ("response" in context) return context.response;
    const { data: invitation, error: revokeError } = await context.admin.from("team_invitations")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", invitationId)
      .eq("organization_id", organizationId)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .select("id,role")
      .maybeSingle();
    if (revokeError) return fail("Non è stato possibile revocare l'invito.", 503);
    if (!invitation) return fail("Invito non trovato, già utilizzato o già revocato.", 404);
    const { error: auditError } = await context.admin.from("audit_events").insert({
      organization_id: organizationId,
      actor_subject: context.subject,
      action: "team_invitation_revoked",
      resource_type: "team_invitation",
      resource_id: invitation.id,
      metadata: { role: invitation.role },
    });
    if (auditError) return fail("Invito revocato, ma registro di sicurezza non disponibile. Avvisa il gestore.", 503);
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

    const raw = await request.text();
    if (raw.length > 4_096) return fail("Richiesta troppo grande.", 413);
    let input: unknown;
    try { input = JSON.parse(raw); } catch { return fail("Richiesta non valida.", 400); }
    if (!input || typeof input !== "object" || Array.isArray(input)) return fail("Richiesta non valida.", 400);
    const body = input as Record<string, unknown>;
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
    if (role === "admin" && context.principal.role !== "owner") {
      return fail("Solo il proprietario può invitare un amministratore.", 403);
    }

    // Limit invitation creation per actor to reduce accidental or abusive bulk sends.
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count: actorInvites, error: actorLimitError } = await admin.from("team_invitations")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .eq("created_by", userData.user.id)
      .gte("created_at", hourAgo);
    if (actorLimitError) return fail("Impossibile verificare il limite di inviti. Riprova.", 503);
    if (isTeamInvitationRateLimited(actorInvites)) {
      return fail("Hai raggiunto il limite di 10 inviti per ora. Riprova più tardi.", 429);
    }

    // Expired pending rows are closed before enforcing the one-open-invite rule.
    const { error: expireError } = await admin.from("team_invitations")
      .update({ revoked_at: new Date().toISOString() })
      .eq("organization_id", organizationId)
      .eq("email", email)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .lte("expires_at", new Date().toISOString());
    if (expireError) return fail("Impossibile aggiornare lo stato degli inviti scaduti.", 503);

    const { data: existing } = await admin.from("team_invitations")
      .select("id")
      .eq("organization_id", organizationId)
      .eq("email", email)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .limit(1);
    if (existing?.length) return fail("Esiste già un invito valido per questo indirizzo.", 409);

    const { count: pendingCount, error: countError } = await admin.from("team_invitations")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString());
    if (countError) return fail("Impossibile verificare il numero di inviti attivi.", 503);
    if ((pendingCount ?? 0) >= TEAM_INVITATION_MAX_PENDING) return fail("Questo studio ha raggiunto il limite di 25 inviti in attesa. Attendi l'accettazione o la scadenza degli inviti esistenti.", 429);

    const rawToken = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = teamInvitationExpiry();
    const { data: invitation, error: insertError } = await admin.from("team_invitations")
      .insert({
        organization_id: organizationId,
        email,
        role,
        token_sha256: tokenHash,
        created_by: userData.user.id,
        expires_at: expiresAt,
      })
      .select("id")
      .single();
    if (insertError || !invitation) return fail("Non è stato possibile creare l'invito. Verifica che la migrazione collaboratori sia applicata.", 503);

    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin).replace(/\/$/, "");
    const inviteUrl = new URL("/", appUrl);
    // Keep the bearer token in the URL fragment: fragments are not sent in HTTP requests or Referer headers.
    inviteUrl.hash = new URLSearchParams({ teamInvite: rawToken }).toString();

    const { error: auditError } = await admin.from("audit_events").insert({
      organization_id: organizationId,
      actor_subject: userData.user.id,
      action: "team_invitation_created",
      resource_type: "team_invitation",
      resource_id: invitation.id,
      metadata: { role, expires_at: expiresAt },
    });
    if (auditError) {
      await admin.from("team_invitations").delete().eq("id", invitation.id);
      return fail("Registro di sicurezza non disponibile: invito annullato.", 503);
    }

    return NextResponse.json({
      invitationUrl: inviteUrl.toString(),
      expiresAt,
      message: "Invito creato. Condividi il link solo con la persona indicata: scade tra 7 giorni ed è utilizzabile una sola volta.",
    }, { status: 201, headers: noStore });
  } catch {
    return fail("Servizio inviti temporaneamente non disponibile.", 503);
  }
}
