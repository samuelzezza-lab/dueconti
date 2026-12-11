import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8192) {
    return NextResponse.json({ error: "Sessione non valida. Accedi nuovamente." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  try {
    if (Number(request.headers.get("content-length") || 0) > 1024) {
      return NextResponse.json({ error: "Richiesta non valida." }, { status: 413 });
    }
    const body = await request.json();
    if (body?.confirmation !== "ELIMINA") {
      return NextResponse.json({ error: "Conferma di eliminazione non valida." }, { status: 400 });
    }

    const base = (process.env.SAMUEL_AUTH_SUPABASE_URL || "https://cetoufgylarhsvjbmbxb.supabase.co").replace(/\/$/, "");
    const serviceKey = process.env.SAMUEL_AUTH_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    const anonKey = process.env.NEXT_PUBLIC_SAMUEL_AUTH_SUPABASE_ANON_KEY || "sb_publishable_ZB8wJti6f9vNVNjd_j4YHg_mXt6fypP";
    if (!base || !serviceKey || !anonKey) {
      return NextResponse.json({ error: "Eliminazione account temporaneamente non disponibile." }, { status: 503 });
    }

    const verified = await fetch(base + "/auth/v1/user", {
      headers: { apikey: anonKey, authorization: "Bearer " + token },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!verified.ok) {
      return NextResponse.json({ error: "Sessione scaduta. Accedi nuovamente." }, { status: 401 });
    }
    const user = await verified.json() as { id?: string };
    if (!user.id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(user.id)) {
      return NextResponse.json({ error: "Account non verificabile." }, { status: 401 });
    }
    const sessionCheck = await fetch(base + "/functions/v1/samuel-session-check", {
      method: "POST",
      headers: { apikey: anonKey, authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: "{}",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const activeSession = await sessionCheck.json().catch(() => ({})) as { active?: boolean };
    if (!sessionCheck.ok || activeSession.active !== true) {
      return NextResponse.json({ error: "Sessione scaduta. Accedi nuovamente." }, { status: 401 });
    }

    // Ask the database for trusted object paths linked to this account.
    const listed = await fetch(base + "/rest/v1/rpc/samuel_account_receipt_paths", {
      method: "POST",
      headers: { apikey: serviceKey, authorization: "Bearer " + serviceKey, "Content-Type": "application/json" },
      body: JSON.stringify({ p_user_id: user.id }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!listed.ok) return NextResponse.json({ error: "Non è stato possibile verificare i file personali." }, { status: 503 });
    const objectRows = await listed.json() as Array<{ path?: string }>;
    const filePaths = [...new Set(objectRows.map(row => row.path).filter((value): value is string =>
      typeof value === "string" && value.length <= 500 && !value.startsWith("/") && !value.split("/").includes("..")
    ))];

    // Storage removal is completed before database deletion; a failure leaves the account intact and retryable.
    for (let index = 0; index < filePaths.length; index += 100) {
      const removed = await fetch(base + "/storage/v1/object/household-receipts", {
        method: "DELETE",
        headers: { apikey: serviceKey, authorization: "Bearer " + serviceKey, "Content-Type": "application/json" },
        body: JSON.stringify({ prefixes: filePaths.slice(index, index + 100) }),
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (!removed.ok) return NextResponse.json({ error: "Non è stato possibile eliminare tutti i file personali. Riprova: l'account non è stato eliminato." }, { status: 503 });
    }

    // Remove quiz attempts, quota data, active subject and flashcard progress in the separate data store.
    const universityBase = (process.env.NEXT_PUBLIC_UNIVERSITY_SUPABASE_URL || "https://eivmktaoxyynjhhwmeri.supabase.co").replace(/\/$/, "");
    const universityAnonKey = process.env.NEXT_PUBLIC_UNIVERSITY_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVpdm1rdGFveHl5bmpoaHdtZXJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg4NTY5MzAsImV4cCI6MjA5NDQzMjkzMH0.XHBMsPMBJgtKU14kbS0tYqWUCTULZrVy69NG0T_MWMw";
    const universityCleanup = await fetch(universityBase + "/functions/v1/university-quiz", {
      method: "POST",
      headers: { apikey: universityAnonKey, authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_account_data" }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const cleanupResult = await universityCleanup.json().catch(() => ({})) as { ok?: boolean; error?: string };
    if (!universityCleanup.ok || cleanupResult.ok !== true) {
      return NextResponse.json({ error: "Non è stato possibile eliminare i dati di quiz e ripasso. L'account non è stato eliminato: riprova." }, { status: 503 });
    }

    const deleted = await fetch(base + "/rest/v1/rpc/samuel_delete_account", {
      method: "POST",
      headers: { apikey: serviceKey, authorization: "Bearer " + serviceKey, "Content-Type": "application/json" },
      body: JSON.stringify({ p_user_id: user.id }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!deleted.ok) {
      return NextResponse.json({ error: "Non è stato possibile completare l'eliminazione. I dati non sono stati confermati come eliminati." }, { status: 503 });
    }
    const result = await deleted.json();
    if (result !== true) {
      return NextResponse.json({ error: "L'account non risulta più presente." }, { status: 404 });
    }
    return NextResponse.json({ ok: true }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Servizio di eliminazione temporaneamente non disponibile." }, { status: 503 });
  }
}
