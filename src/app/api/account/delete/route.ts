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

    const base = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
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

    // Remove private receipt images before deleting their database references.
    // The paths are read from trusted database rows, never from client input.
    const paths = new Set<string>();
    const pageSize = 500;
    for (let offset = 0; offset < 5000; offset += pageSize) {
      const receiptsUrl = new URL(base + "/rest/v1/household_receipts");
      receiptsUrl.searchParams.set("select", "image_path");
      receiptsUrl.searchParams.set("or", "(uploaded_by.eq." + user.id + ",paid_by.eq." + user.id + ")");
      receiptsUrl.searchParams.set("image_path", "not.is.null");
      receiptsUrl.searchParams.set("limit", String(pageSize));
      receiptsUrl.searchParams.set("offset", String(offset));
      const receiptResponse = await fetch(receiptsUrl, {
        headers: { apikey: serviceKey, authorization: "Bearer " + serviceKey },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      if (!receiptResponse.ok) return NextResponse.json({ error: "Non è stato possibile preparare la cancellazione dei file personali." }, { status: 503 });
      const rows = await receiptResponse.json() as Array<{ image_path?: string | null }>;
      for (const row of rows) if (typeof row.image_path === "string" && row.image_path.length <= 500 && !row.image_path.startsWith("/") && !row.image_path.includes("..")) paths.add(row.image_path);
      if (rows.length < pageSize) break;
    }

    // Also clean up orphaned objects stored under this account's private folder.
    const ownedObjectsUrl = new URL(base + "/rest/v1/objects");
    ownedObjectsUrl.searchParams.set("select", "name");
    ownedObjectsUrl.searchParams.set("bucket_id", "eq.household-receipts");
    ownedObjectsUrl.searchParams.set("name", "like.*" + user.id + "/*");
    ownedObjectsUrl.searchParams.set("limit", "1000");
    const ownedObjects = await fetch(ownedObjectsUrl, {
      headers: { apikey: serviceKey, authorization: "Bearer " + serviceKey },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!ownedObjects.ok) return NextResponse.json({ error: "Non è stato possibile verificare i file personali." }, { status: 503 });
    const objectRows = await ownedObjects.json() as Array<{ name?: string }>;
    for (const row of objectRows) if (typeof row.name === "string" && row.name.length <= 500 && !row.name.startsWith("/") && !row.name.includes("..")) paths.add(row.name);

    const filePaths = [...paths];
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
