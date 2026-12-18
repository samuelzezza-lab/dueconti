import { NextRequest, NextResponse } from "next/server";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { decryptCalendarSecret, encryptCalendarSecret, parseCalendarCredentials } from "@/server/medora/calendar-crypto";
import { readCalendarProviderJson, refreshCalendarAccessToken, type CalendarProvider } from "@/server/medora/calendar-provider";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { consumeMedoraRateLimit } from "@/server/medora/rate-limit";
import { readBoundedJson } from "@/server/medora/bounded-json";
import { buildGoogleCalendarEventPayload, buildMicrosoftCalendarEventPayload } from "@/server/medora/calendar-event-payload";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { isHealthcareWorkPilotOrganization } from "@/server/medora/sector-boundary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, max-age=0", "Referrer-Policy": "no-referrer" };

type Appointment = {
  id: string;
  appointment_type: "Visita" | "Controllo" | "Terapia" | "Altro";
  starts_at: string;
  ends_at: string;
  status: "scheduled" | "confirmed" | "cancelled" | "completed" | "no_show";
  assigned_to: string | null;
  created_by: string;
  department_id: string | null;
};
type Link = { id: string; appointment_id: string; external_event_id: string; synced_starts_at: string | null; synced_ends_at: string | null };

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}
function externalEventKey(appointmentId: string) {
  return createHash("sha256").update(appointmentId).digest("hex");
}
async function providerRequest(url: string, token: string, method: string, body?: unknown) {
  return fetch(url, {
    method,
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
      ...(url.includes("graph.microsoft.com") ? { Prefer: 'outlook.timezone="UTC"' } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
}
async function upsertExternalEvent(provider: CalendarProvider, calendarId: string, token: string, appointment: Appointment, link?: Link) {
  if (provider === "google") {
    const base = "https://www.googleapis.com/calendar/v3/calendars/" + encodeURIComponent(calendarId || "primary") + "/events";
    const googleBody = buildGoogleCalendarEventPayload(appointment);
    if (link?.external_event_id) {
      const updated = await providerRequest(base + "/" + encodeURIComponent(link.external_event_id), token, "PATCH", googleBody);
      if (updated.ok) return link.external_event_id;
      if (updated.status !== 404 && updated.status !== 410) throw new Error("Google Calendar non ha aggiornato un appuntamento.");
    }
    const created = await providerRequest(base, token, "POST", {
      id: "s360" + externalEventKey(appointment.id).slice(0, 40),
      ...googleBody,
    });
    if (created.ok) {
      const data = await readCalendarProviderJson(created, 32 * 1024) as { id?: string };
      if (!data.id) throw new Error("Google Calendar non ha restituito l'identificativo dell'evento.");
      return data.id;
    }
    if (created.status === 409) return "s360" + externalEventKey(appointment.id).slice(0, 40);
    throw new Error("Google Calendar non ha salvato un appuntamento.");
  }

  const base = "https://graph.microsoft.com/v1.0/me/events";
  if (link?.external_event_id) {
    const updated = await providerRequest(base + "/" + encodeURIComponent(link.external_event_id), token, "PATCH", buildMicrosoftCalendarEventPayload(appointment));
    if (updated.ok) return link.external_event_id;
    if (updated.status !== 404) throw new Error("Outlook non ha aggiornato un appuntamento.");
  }
  const created = await providerRequest(base, token, "POST", buildMicrosoftCalendarEventPayload(appointment, true));
  if (!created.ok) throw new Error("Outlook non ha salvato un appuntamento.");
  const data = await readCalendarProviderJson(created, 32 * 1024) as { id?: string };
  if (!data.id) throw new Error("Outlook non ha restituito l'identificativo dell'evento.");
  return data.id;
}
async function deleteExternalEvent(provider: CalendarProvider, calendarId: string, token: string, eventId: string) {
  const url = provider === "google"
    ? "https://www.googleapis.com/calendar/v3/calendars/" + encodeURIComponent(calendarId || "primary") + "/events/" + encodeURIComponent(eventId)
    : "https://graph.microsoft.com/v1.0/me/events/" + encodeURIComponent(eventId);
  const response = await providerRequest(url, token, "DELETE");
  if (!response.ok && response.status !== 404 && response.status !== 410) {
    throw new Error(provider === "google" ? "Google Calendar non ha eliminato un appuntamento annullato." : "Outlook non ha eliminato un appuntamento annullato.");
  }
}


export async function POST(request: NextRequest) {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token || token.length > 8192) return fail("Accesso richiesto.", 401);

  const parsed = await readBoundedJson(request, 2_048);
  if (!parsed.ok) return fail(parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", parsed.tooLarge ? 413 : 400);
  const input = parsed.value;

  const organizationId = input.organizationId;
  const connectionId = input.connectionId;
  if (typeof organizationId !== "string" || typeof connectionId !== "string" ||
      !isCanonicalUuid(organizationId) || !isCanonicalUuid(connectionId)) {
    return fail("Seleziona un collegamento valido.", 400);
  }
  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return fail("Servizio agenda non configurato.", 503);

  try {
    const userClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData.user) return fail("Sessione non valida.", 401);
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false }, db: { schema: "medora" } });
    if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) return fail("Sessione revocata o non più attiva.", 401);
    const { data: memberships, error: membershipError } = await admin.from("memberships")
      .select("organization_id,user_subject,role,status").eq("user_subject", userData.user.id);
    if (membershipError || !memberships) return fail("Impossibile verificare lo studio.", 503);
    const records: MembershipRecord[] = memberships.map((m) => ({
      organizationId: m.organization_id, role: m.role,
      status: m.status === "active" ? "active" : m.status === "suspended" ? "suspended" : "invited",
    }));
    const context = await resolveMedoraRequestContext({ subject: userData.user.id }, organizationId, "appointments:write", { listForSubject: async () => records });
    if (!context.ok || !["owner", "admin", "professional"].includes(context.principal.role)) return fail("Solo un professionista o un amministratore può sincronizzare gli appuntamenti.", 403);
    if (!(await isHealthcareWorkPilotOrganization(admin, context.principal.organizationId))) return fail("La sincronizzazione degli appuntamenti è disponibile soltanto negli spazi sanitari.", 403);
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return fail("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403);

    let query = admin.from("calendar_connections")
      .select("id,provider,professional_subject,external_calendar_id,credential_ciphertext,status")
      .eq("id", connectionId).eq("organization_id", organizationId).eq("status", "connected");
    if (context.principal.role === "professional") query = query.eq("professional_subject", userData.user.id);
    const { data: connection, error: connectionError } = await query.maybeSingle();
    if (connectionError || !connection) return fail("Calendario non trovato o non autorizzato. Potrebbe essere necessario ricollegarlo.", 409);
    if (connection.provider !== "google" && connection.provider !== "microsoft") return fail("Questo fornitore non supporta ancora la sincronizzazione degli appuntamenti.", 501);

    const syncRateLimit = await consumeMedoraRateLimit(
      admin, serviceKey, "professional_calendar_sync", connection.id, 3600, 20,
    );
    if (syncRateLimit === "unavailable") return fail("Protezione sincronizzazione temporaneamente non disponibile. Riprova.", 503);
    if (syncRateLimit === "limited") {
      return NextResponse.json(
        { error: "Hai raggiunto il limite di 20 sincronizzazioni degli appuntamenti per questo calendario ogni ora." },
        { status: 429, headers: { ...noStore, "Retry-After": "3600" } },
      );
    }

    const credentials = parseCalendarCredentials(decryptCalendarSecret(connection.credential_ciphertext));
    let accessToken = credentials.access_token;
    if (credentials.expires_at <= Date.now() + 60_000) {
      if (!credentials.refresh_token) {
        await admin.from("calendar_connections").update({ status: "reauthorization_required", last_error_code: "refresh_token_missing" }).eq("id", connection.id);
        return fail("Ricollega il calendario per autorizzare la gestione degli appuntamenti.", 409);
      }
      try {
        const refreshed = await refreshCalendarAccessToken(connection.provider as CalendarProvider, credentials.refresh_token);
        accessToken = refreshed.access_token!;
        const updatedCredentials = {
          ...credentials,
          access_token: refreshed.access_token,
          refresh_token: refreshed.refresh_token ?? credentials.refresh_token,
          expires_at: Date.now() + (refreshed.expires_in ?? 3600) * 1000,
        };
        const { error } = await admin.from("calendar_connections").update({ credential_ciphertext: encryptCalendarSecret(JSON.stringify(updatedCredentials)) }).eq("id", connection.id);
        if (error) return fail("Non è stato possibile aggiornare in modo sicuro il token.", 503);
      } catch {
        await admin.from("calendar_connections").update({ status: "reauthorization_required", last_error_code: "refresh_failed" }).eq("id", connection.id);
        return fail("Ricollega il calendario: l'autorizzazione deve essere rinnovata.", 409);
      }
    }

    const now = new Date();
    const horizon = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    const { data: links, error: linksError } = await admin.from("calendar_event_links")
      .select("id,appointment_id,external_event_id,synced_starts_at,synced_ends_at").eq("connection_id", connection.id).limit(501);
    if (linksError) return fail("Impossibile leggere lo stato di sincronizzazione.", 503);
    if ((links ?? []).length > 500) return fail("Questo calendario contiene troppi collegamenti da sincronizzare in una singola operazione. Contatta l’amministratore per una sincronizzazione assistita.", 409);
    const existingLinks = (links ?? []) as Link[];
    const linkedIds = existingLinks.map((item) => item.appointment_id);
    const { data: mappedAppointments, error: mappedError } = linkedIds.length
      ? await admin.from("appointments").select("id,appointment_type,starts_at,ends_at,status,assigned_to,created_by,department_id")
          .eq("organization_id", organizationId).in("id", linkedIds)
      : { data: [], error: null };
    if (mappedError) return fail("Impossibile leggere gli appuntamenti già sincronizzati.", 503);
    const appointmentsById = new Map<string, Appointment>();
    const inaccessibleAppointmentIds = new Set<string>();
    for (const item of (mappedAppointments ?? []) as Appointment[]) {
      const access = await requireMedoraResourceDepartmentAccess(
        admin, organizationId, item.department_id ?? null, userData.user.id,
      );
      if (access.allowed) appointmentsById.set(item.id, item);
      else inaccessibleAppointmentIds.add(item.id);
    }

    const { data: upcoming, error: appointmentsError } = await admin.from("appointments")
      .select("id,appointment_type,starts_at,ends_at,status,assigned_to,created_by,department_id")
      .eq("organization_id", organizationId)
      .gte("ends_at", now.toISOString()).lt("starts_at", horizon.toISOString())
      .or("assigned_to.eq." + connection.professional_subject + ",and(assigned_to.is.null,created_by.eq." + connection.professional_subject + ")")
      .limit(501);
    if (appointmentsError) return fail("Impossibile leggere gli appuntamenti dello studio.", 503);
    if ((upcoming ?? []).length > 500) return fail("Troppi appuntamenti nei prossimi 60 giorni per una singola sincronizzazione. Restringi il periodo o chiedi supporto all’amministratore.", 409);
    const accessibleUpcoming: Appointment[] = [];
    for (const item of (upcoming ?? []) as Appointment[]) {
      const access = await requireMedoraResourceDepartmentAccess(
        admin, organizationId, item.department_id ?? null, userData.user.id,
      );
      if (access.allowed) {
        accessibleUpcoming.push(item);
        appointmentsById.set(item.id, item);
      }
    }

    const linksByAppointment = new Map(existingLinks.map((item) => [item.appointment_id, item] as const));
    const { data: busySlots, error: busySlotsError } = await admin.from("calendar_busy_slots")
      .select("starts_at,ends_at")
      .eq("organization_id", organizationId)
      .eq("professional_subject", connection.professional_subject)
      .lt("starts_at", horizon.toISOString())
      .gt("ends_at", now.toISOString()).limit(2001);
    if (busySlotsError) return fail("Impossibile verificare le sovrapposizioni con il calendario esterno.", 503);
    if ((busySlots ?? []).length > 2000) return fail("Troppi intervalli esterni da verificare in una singola sincronizzazione. Riprova dopo aver ridotto gli eventi collegati.", 409);
    const { data: professionalConnections, error: professionalConnectionsError } = await admin.from("calendar_connections")
      .select("id")
      .eq("organization_id", organizationId)
      .eq("professional_subject", connection.professional_subject)
      .neq("status", "disconnected").limit(101);
    if (professionalConnectionsError) return fail("Impossibile verificare i calendari collegati.", 503);
    if ((professionalConnections ?? []).length > 100) return fail("Troppi calendari collegati al professionista per una singola sincronizzazione.", 409);
    const professionalConnectionIds = (professionalConnections ?? []).map((item) => item.id);
    const { data: professionalLinks, error: professionalLinksError } = professionalConnectionIds.length
      ? await admin.from("calendar_event_links").select("synced_starts_at,synced_ends_at")
          .in("connection_id", professionalConnectionIds).limit(5001)
      : { data: [], error: null };
    if (professionalLinksError) return fail("Impossibile verificare gli eventi già sincronizzati.", 503);
    if ((professionalLinks ?? []).length > 5000) return fail("Troppi eventi già sincronizzati da confrontare in una singola operazione.", 409);
    const ownSyncedIntervals = new Set((professionalLinks ?? [])
      .filter((item) => item.synced_starts_at && item.synced_ends_at)
      .map((item) => new Date(item.synced_starts_at!).getTime() + "|" + new Date(item.synced_ends_at!).getTime()));
    const hasExternalConflict = (appointment: Appointment) => (busySlots ?? []).some((slot) => {
      const intervalKey = new Date(slot.starts_at).getTime() + "|" + new Date(slot.ends_at).getTime();
      return !ownSyncedIntervals.has(intervalKey) &&
        new Date(slot.starts_at).getTime() < new Date(appointment.ends_at).getTime() &&
        new Date(slot.ends_at).getTime() > new Date(appointment.starts_at).getTime();
    });
    let created = 0;
    let updated = 0;
    let deleted = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const [appointmentId, link] of linksByAppointment) {
      const appointment = appointmentsById.get(appointmentId);
      if (!appointment && inaccessibleAppointmentIds.has(appointmentId)) continue;
      const belongsToProfessional = appointment && (appointment.assigned_to || appointment.created_by) === connection.professional_subject;
      const shouldDelete = !appointment || appointment.status === "cancelled" || !belongsToProfessional;
      if (shouldDelete) {
        try {
          await deleteExternalEvent(connection.provider as CalendarProvider, connection.external_calendar_id || "primary", accessToken, link.external_event_id);
          const { error } = await admin.from("calendar_event_links").delete().eq("id", link.id);
          if (error) throw new Error("Evento rimosso dal calendario, ma stato locale non aggiornato.");
          deleted++;
        } catch (error) {
          failed++;
          errors.push(error instanceof Error ? error.message : "Errore durante l'eliminazione di un evento.");
        }
        continue;
      }
      if (!appointment || !["scheduled", "confirmed"].includes(appointment.status)) continue;
      if (hasExternalConflict(appointment)) {
        failed++;
        errors.push("Conflitto con un altro evento esterno: appuntamento non sincronizzato.");
        continue;
      }
      try {
        const eventId = await upsertExternalEvent(connection.provider as CalendarProvider, connection.external_calendar_id || "primary", accessToken, appointment, link);
        const { error } = await admin.from("calendar_event_links").update({
          external_event_id: eventId,
          synced_starts_at: appointment.starts_at,
          synced_ends_at: appointment.ends_at,
          synced_at: new Date().toISOString(),
        }).eq("id", link.id);
        if (error) throw new Error("Evento aggiornato, ma stato locale non aggiornato.");
        updated++;
      } catch (error) {
        failed++;
        errors.push(error instanceof Error ? error.message : "Errore durante l'aggiornamento di un appuntamento.");
      }
    }

    for (const appointment of accessibleUpcoming) {
      if (!["scheduled", "confirmed"].includes(appointment.status) ||
          (appointment.assigned_to || appointment.created_by) !== connection.professional_subject ||
          linksByAppointment.has(appointment.id)) continue;
      if (hasExternalConflict(appointment)) {
        failed++;
        errors.push("Conflitto con un evento esterno: appuntamento non inviato.");
        continue;
      }
      try {
        const eventId = await upsertExternalEvent(connection.provider as CalendarProvider, connection.external_calendar_id || "primary", accessToken, appointment);
        const { error } = await admin.from("calendar_event_links").upsert({
          organization_id: organizationId,
          connection_id: connection.id,
          appointment_id: appointment.id,
          external_event_id: eventId,
          synced_starts_at: appointment.starts_at,
          synced_ends_at: appointment.ends_at,
          synced_at: new Date().toISOString(),
        }, { onConflict: "connection_id,appointment_id" });
        if (error) throw new Error("Evento inviato, ma non è stato possibile registrare la sincronizzazione.");
        created++;
      } catch (error) {
        failed++;
        errors.push(error instanceof Error ? error.message : "Errore durante la sincronizzazione di un appuntamento.");
      }
    }

    const { error: auditError } = await admin.from("audit_events").insert({
      organization_id: organizationId,
      actor_subject: userData.user.id,
      action: "calendar_events_synced",
      resource_type: "calendar_connection",
      resource_id: connection.id,
      metadata: { provider: connection.provider, created, updated, deleted, failed, range_days: 60 },
    });
    if (auditError) return fail("Sincronizzazione eseguita, ma il registro di sicurezza non è stato aggiornato.", 503);
    const { error: connectionStatusError } = await admin.from("calendar_connections").update({
      last_error_code: failed ? "event_sync_partial_failure" : null,
      updated_at: new Date().toISOString(),
    }).eq("id", connection.id);
    if (connectionStatusError) return fail("Sincronizzazione completata, ma non è stato possibile aggiornare lo stato del collegamento.", 503);
    return NextResponse.json({ ok: failed === 0, created, updated, deleted, failed, errors: errors.slice(0, 3) }, { status: failed ? 207 : 200, headers: noStore });
  } catch {
    return fail("Non è stato possibile sincronizzare gli appuntamenti. Riprova.", 503);
  }
}
