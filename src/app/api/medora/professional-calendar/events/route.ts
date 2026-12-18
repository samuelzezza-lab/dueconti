import { NextRequest, NextResponse } from "next/server";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { decryptCalendarSecret, encryptCalendarSecret, parseCalendarCredentials } from "@/server/medora/calendar-crypto";
import { readCalendarProviderJson, refreshCalendarAccessToken, type CalendarProvider } from "@/server/medora/calendar-provider";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { consumeMedoraRateLimit } from "@/server/medora/rate-limit";
import { readBoundedJson } from "@/server/medora/bounded-json";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { getWorkPilotOrganizationSector } from "@/server/medora/sector-boundary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, max-age=0", "Referrer-Policy": "no-referrer" };
const sectors = ["finance", "electric", "plumbing", "legal", "construction", "automotive", "real_estate", "logistics", "hospitality", "hr", "other"] as const;

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

export async function POST(request: NextRequest) {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token || token.length > 8192) return fail("Accesso richiesto.", 401);

  const parsed = await readBoundedJson(request, 4_096);
  if (!parsed.ok) return fail(parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", parsed.tooLarge ? 413 : 400);
  const input = parsed.value;
  const organizationId = input.organizationId;
  const jobId = input.jobId;
  const connectionId = input.connectionId;
  const sector = input.sector;
  if (typeof organizationId !== "string" || typeof jobId !== "string" || typeof connectionId !== "string" ||
      !isCanonicalUuid(organizationId) || !isCanonicalUuid(jobId) || !isCanonicalUuid(connectionId) ||
      typeof sector !== "string" || !sectors.includes(sector as typeof sectors[number])) {
    return fail("Seleziona un lavoro, un calendario e un settore validi.", 400);
  }

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return fail("Servizio calendario non configurato.", 503);

  try {
    const userClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData.user) return fail("Sessione non valida.", 401);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false }, db: { schema: "medora" } });
    if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) return fail("Sessione revocata o non più attiva.", 401);
    const { data: memberships, error: membershipError } = await admin.from("memberships")
      .select("organization_id,user_subject,role,status").eq("user_subject", userData.user.id);
    if (membershipError || !memberships) return fail("Impossibile verificare lo studio.", 503);
    const records: MembershipRecord[] = memberships.map((member) => ({
      organizationId: member.organization_id, role: member.role,
      status: member.status === "active" ? "active" : member.status === "suspended" ? "suspended" : "invited",
    }));
    const context = await resolveMedoraRequestContext({ subject: userData.user.id }, organizationId, "appointments:write", { listForSubject: async () => records });
    if (!context.ok || !["owner", "admin", "professional"].includes(context.principal.role)) {
      return fail("Non hai i permessi per sincronizzare il calendario.", 403);
    }
    const organizationSector = await getWorkPilotOrganizationSector(admin, context.principal.organizationId);
    if (!organizationSector.ok) return fail("Lo spazio non ha un settore assegnato.", 403);
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return fail("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403);

    const departmentAccess = await requireMedoraResourceDepartmentAccess(admin, organizationId, null, userData.user.id);
    if (!departmentAccess.allowed) return fail("La sincronizzazione esterna è sospesa per gli account con reparti: il lavoro non dispone ancora di un reparto verificabile.", 403);

    const { data: job, error: jobError } = await admin.from("professional_jobs")
      .select("id,organization_id,sector,title,description,scheduled_starts_at,scheduled_ends_at")
      .eq("id", jobId).eq("organization_id", organizationId).eq("sector", sector).maybeSingle();
    if (jobError || !job) return fail("Lavoro non trovato.", 404);
    if (!job.scheduled_starts_at || !job.scheduled_ends_at ||
        Date.parse(job.scheduled_ends_at) <= Date.parse(job.scheduled_starts_at)) {
      return fail("Imposta prima data e ora di inizio e fine del lavoro.", 400);
    }

    let connectionQuery = admin.from("calendar_connections")
      .select("id,provider,professional_subject,external_account_label,external_calendar_id,credential_ciphertext,status")
      .eq("id", connectionId).eq("organization_id", organizationId).eq("status", "connected");
    if (context.principal.role === "professional") connectionQuery = connectionQuery.eq("professional_subject", userData.user.id);
    const { data: connection, error: connectionError } = await connectionQuery.maybeSingle();
    if (connectionError || !connection) return fail("Calendario non trovato o non autorizzato.", 404);
    if (connection.provider !== "google" && connection.provider !== "microsoft") return fail("Provider calendario non supportato.", 400);

    const limit = await consumeMedoraRateLimit(admin, serviceKey, "professional_calendar_sync", connection.id, 3600, 20);
    if (limit === "unavailable") return fail("Protezione sincronizzazione temporaneamente non disponibile.", 503);
    if (limit === "limited") return NextResponse.json(
      { error: "Hai raggiunto il limite di 20 aggiornamenti calendario per ora." },
      { status: 429, headers: { ...noStore, "Retry-After": "3600" } },
    );

    const { data: existingLink, error: linkError } = await admin.from("professional_job_calendar_events")
      .select("id,external_event_id").eq("organization_id", organizationId)
      .eq("job_id", jobId).eq("connection_id", connectionId).maybeSingle();
    if (linkError) return fail("Impossibile leggere il collegamento al calendario.", 503);    if (!existingLink) {
      const { data: conflicts, error: conflictError } = await admin.from("calendar_busy_slots")
        .select("id").eq("organization_id", organizationId).eq("connection_id", connectionId)
        .lt("starts_at", job.scheduled_ends_at).gt("ends_at", job.scheduled_starts_at).limit(1);
      if (conflictError) return fail("Impossibile verificare eventuali sovrapposizioni. Aggiorna le disponibilità e riprova.", 503);
      if (conflicts?.length) return fail("Il calendario collegato risulta occupato in questa fascia. Aggiorna le disponibilità o scegli un altro orario.", 409);
    }

    let credentials = parseCalendarCredentials(decryptCalendarSecret(connection.credential_ciphertext));
    let accessToken = credentials.access_token;
    if (credentials.expires_at <= Date.now() + 60_000) {
      if (!credentials.refresh_token) {
        await admin.from("calendar_connections").update({ status: "reauthorization_required", last_error_code: "refresh_token_missing" }).eq("id", connection.id);
        return fail("Ricollega il calendario: l'autorizzazione è scaduta.", 409);
      }
      try {
        const refreshed = await refreshCalendarAccessToken(connection.provider as CalendarProvider, credentials.refresh_token);
        accessToken = refreshed.access_token;
        credentials = {
          access_token: refreshed.access_token,
          refresh_token: refreshed.refresh_token ?? credentials.refresh_token,
          expires_at: Date.now() + (refreshed.expires_in ?? 3600) * 1000,
          scope: refreshed.scope ?? credentials.scope ?? null,
          token_type: refreshed.token_type ?? credentials.token_type ?? "Bearer",
        };
        const { error: tokenError } = await admin.from("calendar_connections").update({
          credential_ciphertext: encryptCalendarSecret(JSON.stringify(credentials)),
          last_error_code: null,
        }).eq("id", connection.id);
        if (tokenError) return fail("Token rinnovato ma non salvato in modo sicuro. Riprova.", 503);
      } catch {
        await admin.from("calendar_connections").update({ status: "reauthorization_required", last_error_code: "token_refresh_failed" }).eq("id", connection.id);
        return fail("Ricollega il calendario: non è stato possibile rinnovare l'autorizzazione.", 409);
      }
    }

    // Data minimization: do not copy customer identity into third-party calendars.
    // Only the work description explicitly entered by the professional is synced.
    const description = typeof job.description === "string" ? job.description : "";
    const start = new Date(job.scheduled_starts_at).toISOString();
    const end = new Date(job.scheduled_ends_at).toISOString();
    const googleCalendarId = encodeURIComponent(connection.external_calendar_id || "primary");
    const googleBase = "https://www.googleapis.com/calendar/v3/calendars/" + googleCalendarId + "/events";
    const microsoftBase = "https://graph.microsoft.com/v1.0/me/events";
    const isGoogle = connection.provider === "google";
    const stableEventId = createHash("sha256").update(job.id).digest("hex");
    const eventBody = isGoogle ? {
      ...(existingLink?.external_event_id ? {} : { id: stableEventId }),
      summary: job.title,
      description,
      start: { dateTime: start, timeZone: "Europe/Rome" },
      end: { dateTime: end, timeZone: "Europe/Rome" },
    } : {
      subject: job.title,
      ...(existingLink?.external_event_id ? {} : { transactionId: stableEventId }),
      body: { contentType: "text", content: description },
      start: { dateTime: start.replace("Z", ""), timeZone: "UTC" },
      end: { dateTime: end.replace("Z", ""), timeZone: "UTC" },
    };
    const targetUrl = isGoogle
      ? googleBase + (existingLink?.external_event_id ? "/" + encodeURIComponent(existingLink.external_event_id) : "")
      : microsoftBase + (existingLink?.external_event_id ? "/" + encodeURIComponent(existingLink.external_event_id) : "");
    let providerResponse = await fetch(targetUrl, {
      method: existingLink?.external_event_id ? "PATCH" : "POST",
      headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
      body: JSON.stringify(eventBody),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    // Recover a deterministic Google event if the provider accepted creation but the local link write failed.
    if (isGoogle && !existingLink?.external_event_id && providerResponse.status === 409) {
      const recovered = await fetch(googleBase + "/" + stableEventId, {
        headers: { Authorization: "Bearer " + accessToken },
        cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
      });
      if (recovered.ok) providerResponse = recovered;
    }
    if (!providerResponse.ok) {
      if (providerResponse.status === 401 || providerResponse.status === 403) {
        await admin.from("calendar_connections").update({ last_error_code: "provider_write_denied" }).eq("id", connection.id);
      }
      return fail("Il provider non ha salvato l'appuntamento. Verifica i permessi del calendario e riprova.", 502);
    }
    const providerEvent = await readCalendarProviderJson(providerResponse, 64 * 1024);
    const externalEventId = typeof providerEvent.id === "string" ? providerEvent.id : existingLink?.external_event_id;
    if (!externalEventId || externalEventId.length > 512) return fail("Il provider non ha restituito un identificativo evento valido.", 502);

    const now = new Date().toISOString();
    const { error: saveLinkError } = await admin.from("professional_job_calendar_events").upsert({
      organization_id: organizationId,
      job_id: jobId,
      connection_id: connectionId,
      provider: connection.provider,
      external_event_id: externalEventId,
      sync_status: "synced",
      last_synced_at: now,
      last_error_code: null,
      updated_at: now,
    }, { onConflict: "organization_id,job_id,connection_id" });
    if (saveLinkError) return fail("Evento creato sul calendario ma collegamento locale non salvato. Non ripetere l'operazione; contatta il gestore.", 503);

    const { error: updateConnectionError } = await admin.from("calendar_connections")
      .update({ last_synced_at: now, last_error_code: null }).eq("id", connection.id);
    if (updateConnectionError) return fail("Evento sincronizzato ma stato del calendario non aggiornato.", 503);
    const { error: auditError } = await admin.from("audit_events").insert({
      organization_id: organizationId,
      actor_subject: userData.user.id,
      action: existingLink?.external_event_id ? "professional_job_calendar_event_updated" : "professional_job_calendar_event_created",
      resource_type: "professional_job",
      resource_id: jobId,
      metadata: { provider: connection.provider, connection_id: connection.id },
    });
    if (auditError) return fail("Evento sincronizzato ma registro di sicurezza non aggiornato.", 503);
    return NextResponse.json({ ok: true, provider: connection.provider, externalEventId, updated: Boolean(existingLink?.external_event_id) }, { headers: noStore });
  } catch {
    return fail("Non è stato possibile sincronizzare il lavoro con il calendario.", 503);
  }
}
