import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { decryptCalendarSecret, encryptCalendarSecret } from "@/server/medora/calendar-crypto";
import { readCalendarProviderJson } from "@/server/medora/calendar-provider";
import { refreshCalendarAccessToken, type CalendarProvider } from "@/server/medora/calendar-provider";
import { parseGoogleFreeBusy, parseMicrosoftSchedule } from "@/server/medora/calendar-availability";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { consumeMedoraRateLimit } from "@/server/medora/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, max-age=0", "Referrer-Policy": "no-referrer" };

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}
function toIso(value: string) {
  return /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? new Date(value).toISOString() : new Date(value + "Z").toISOString();
}
function hashSlot(start: string, end: string) {
  return createHash("sha256").update(start + "|" + end).digest("hex");
}

async function readBoundedJson(request: NextRequest): Promise<{ ok: true; value: Record<string, unknown> } | { ok: false; tooLarge: boolean }> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json" || !request.body) return { ok: false, tooLarge: false };
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > 2_048) return { ok: false, tooLarge: true };
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > 2_048) { await reader.cancel(); return { ok: false, tooLarge: true }; }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try {
    const parsed: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { ok: false, tooLarge: false };
    return { ok: true, value: parsed as Record<string, unknown> };
  } catch { return { ok: false, tooLarge: false }; }
}

export async function POST(request: NextRequest) {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token || token.length > 8192) return fail("Accesso richiesto.", 401);
  const parsed = await readBoundedJson(request);
  if (!parsed.ok) return fail(parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", parsed.tooLarge ? 413 : 400);
  const input = parsed.value;

  const organizationId = input.organizationId;
  const connectionId = input.connectionId;
  if (typeof organizationId !== "string" || typeof connectionId !== "string" ||
      !/^[0-9a-f-]{36}$/i.test(organizationId) || !/^[0-9a-f-]{36}$/i.test(connectionId)) {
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
    const context = await resolveMedoraRequestContext({ subject: userData.user.id }, organizationId, "appointments:read", { listForSubject: async () => records });
    if (!context.ok || !["owner", "admin", "professional"].includes(context.principal.role)) return fail("Solo un professionista o un amministratore può sincronizzare un calendario.", 403);

    let query = admin.from("calendar_connections").select("id,provider,professional_subject,external_account_label,external_calendar_id,credential_ciphertext")
      .eq("id", connectionId).eq("organization_id", organizationId).eq("status", "connected");
    if (context.principal.role === "professional") query = query.eq("professional_subject", userData.user.id);
    const { data: connection, error: connectionError } = await query.maybeSingle();
    if (connectionError || !connection) return fail("Calendario non trovato o non autorizzato.", 404);
    if (connection.provider !== "google" && connection.provider !== "microsoft") {
      return fail("Questo fornitore non supporta ancora la sincronizzazione automatica.", 501);
    }

    const syncRateLimit = await consumeMedoraRateLimit(
      admin, serviceKey, "professional_calendar_sync", connection.id, 3600, 20,
    );
    if (syncRateLimit === "unavailable") return fail("Protezione sincronizzazione temporaneamente non disponibile. Riprova.", 503);
    if (syncRateLimit === "limited") {
      return NextResponse.json(
        { error: "Hai raggiunto il limite di 20 sincronizzazioni per questo calendario ogni ora." },
        { status: 429, headers: { ...noStore, "Retry-After": "3600" } },
      );
    }

    const from = new Date();
    const to = new Date(from.getTime() + 60 * 24 * 60 * 60 * 1000);
    const credentials = JSON.parse(decryptCalendarSecret(connection.credential_ciphertext)) as {
      access_token: string; refresh_token: string | null; expires_at: number;
    };
    let accessToken = credentials.access_token;
    if (credentials.expires_at <= Date.now() + 60_000) {
      if (!credentials.refresh_token) {
        await admin.from("calendar_connections").update({ status: "reauthorization_required", last_error_code: "refresh_token_missing" }).eq("id", connection.id);
        return fail("Ricollega il calendario: l'autorizzazione è scaduta.", 409);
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
        const { error: credentialUpdateError } = await admin.from("calendar_connections").update({ credential_ciphertext: encryptCalendarSecret(JSON.stringify(updatedCredentials)) }).eq("id", connection.id);
        if (credentialUpdateError) return fail("Non è stato possibile aggiornare in modo sicuro il token. Ricollega il calendario.", 503);
      } catch {
        await admin.from("calendar_connections").update({ status: "reauthorization_required", last_error_code: "refresh_failed" }).eq("id", connection.id);
        return fail("Ricollega il calendario: l'autorizzazione deve essere rinnovata.", 409);
      }
    }

    let busy: Array<{ start: string; end: string }> = [];
    if (connection.provider === "google") {
      const response = await fetch("https://www.googleapis.com/calendar/v3/freeBusy", {
        method: "POST",
        headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
        body: JSON.stringify({ timeMin: from.toISOString(), timeMax: to.toISOString(), timeZone: "UTC", items: [{ id: connection.external_calendar_id || "primary" }] }),
        cache: "no-store", signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) return fail("Google Calendar non ha restituito le disponibilità. Riprova o ricollega l'account.", 502);
      const data = await readCalendarProviderJson(response, 256 * 1024) as { calendars?: Record<string, { errors?: Array<{ domain?: string; reason?: string }>; busy?: Array<{ start?: string; end?: string }> }> };
      try {
        busy = parseGoogleFreeBusy(data, connection.external_calendar_id || "primary");
      } catch {
        return fail("Google Calendar non ha confermato le disponibilità. Le fasce già note sono state mantenute; riprova o ricollega l'account.", 502);
      }
    } else if (connection.provider === "microsoft") {
      if (!connection.external_account_label) return fail("L'account Outlook non ha un indirizzo utilizzabile per verificare la disponibilità.", 409);
      const response = await fetch("https://graph.microsoft.com/v1.0/me/calendar/getSchedule", {
        method: "POST",
        headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json", Prefer: 'outlook.timezone="UTC"' },
        body: JSON.stringify({
          schedules: [connection.external_account_label],
          startTime: { dateTime: from.toISOString().replace("Z", ""), timeZone: "UTC" },
          endTime: { dateTime: to.toISOString().replace("Z", ""), timeZone: "UTC" },
          availabilityViewInterval: 15,
        }),
        cache: "no-store", signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) return fail("Outlook non ha restituito le disponibilità. Verifica che l'account sia Microsoft 365 aziendale o scolastico.", 502);
      const data = await readCalendarProviderJson(response, 256 * 1024) as { value?: Array<{ error?: { code?: string; message?: string }; scheduleItems?: Array<{ start?: { dateTime?: string }; end?: { dateTime?: string }; status?: string }> }> };
      try {
        busy = parseMicrosoftSchedule(data).map((slot) => ({ start: toIso(slot.start), end: toIso(slot.end) }));
      } catch {
        return fail("Outlook non ha confermato le disponibilità. Le fasce già note sono state mantenute; verifica l'account e riprova.", 502);
      }
    } else {
      return fail("Questo fornitore non supporta ancora la sincronizzazione automatica.", 501);
    }

    const normalized = busy
      .map((slot) => ({ starts_at: new Date(slot.start).toISOString(), ends_at: new Date(slot.end).toISOString() }))
      .filter((slot) => Number.isFinite(Date.parse(slot.starts_at)) && Number.isFinite(Date.parse(slot.ends_at)) &&
        Date.parse(slot.ends_at) > Date.parse(slot.starts_at) && Date.parse(slot.starts_at) < to.getTime() && Date.parse(slot.ends_at) > from.getTime())
      .map((slot) => ({
        connection_id: connection.id,
        organization_id: organizationId,
        professional_subject: connection.professional_subject,
        external_event_hash: hashSlot(slot.starts_at, slot.ends_at),
        starts_at: slot.starts_at,
        ends_at: slot.ends_at,
      }));
    const unique = Array.from(new Map(normalized.map((slot) => [slot.external_event_hash, slot])).values());
    if (unique.length) {
      const { error: upsertError } = await admin.from("calendar_busy_slots").upsert(unique, { onConflict: "connection_id,external_event_hash" });
      if (upsertError) return fail("Disponibilità recuperate ma non salvate. Riprova.", 503);
      const keep = unique.map((slot) => slot.external_event_hash);
      const { error: cleanupError } = await admin.from("calendar_busy_slots").delete()
        .eq("connection_id", connection.id).gte("starts_at", from.toISOString()).lt("starts_at", to.toISOString())
        .not("external_event_hash", "in", "(" + keep.join(",") + ")");
      if (cleanupError) return fail("Sincronizzazione incompleta: riprova per aggiornare le fasce occupate.", 503);
      // Keep an event that started before the sync window but is still in progress.
      const { error: oldError } = await admin.from("calendar_busy_slots").delete().eq("connection_id", connection.id).lte("ends_at", from.toISOString());
      if (oldError) return fail("Disponibilità aggiornate, ma non è stato possibile eliminare gli intervalli scaduti.", 503);
      const { error: futureError } = await admin.from("calendar_busy_slots").delete().eq("connection_id", connection.id).gte("starts_at", to.toISOString());
      if (futureError) return fail("Disponibilità aggiornate, ma non è stato possibile pulire gli intervalli futuri.", 503);
    } else {
      const { error: clearError } = await admin.from("calendar_busy_slots").delete().eq("connection_id", connection.id);
      if (clearError) return fail("Non è stato possibile aggiornare le fasce occupate.", 503);
    }
    const { error: syncStateError } = await admin.from("calendar_connections")
      .update({ last_synced_at: new Date().toISOString(), last_error_code: null })
      .eq("id", connection.id);
    if (syncStateError) return fail("Disponibilità aggiornate, ma lo stato della sincronizzazione non è stato registrato.", 503);
    const { error: auditError } = await admin.from("audit_events").insert({
      organization_id: organizationId,
      actor_subject: userData.user.id,
      action: "calendar_availability_synced",
      resource_type: "calendar_connection",
      resource_id: connection.id,
      metadata: { provider: connection.provider, busy_slots: unique.length, range_days: 60 },
    });
    if (auditError) return fail("Disponibilità aggiornate, ma il registro di sicurezza non è stato aggiornato. Avvisa il gestore.", 503);
    return NextResponse.json({ ok: true, busySlots: unique.length, syncedAt: new Date().toISOString() }, { headers: noStore });
  } catch {
    return fail("Non è stato possibile sincronizzare le disponibilità. Riprova.", 503);
  }
}
