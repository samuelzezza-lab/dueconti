import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const incoming = new URL(request.url);
  const query = (incoming.searchParams.get("query") || "").trim().slice(0, 80);
  const city = (incoming.searchParams.get("city") || "").trim().slice(0, 60);
  const sort = incoming.searchParams.get("sort") || "relevance";
  const limitRaw = Number(incoming.searchParams.get("limit") || 12);
  const limit = Number.isInteger(limitRaw) ? Math.min(25, Math.max(1, limitRaw)) : 12;
  if (!query) return NextResponse.json({ error: "Inserisci il prodotto da cercare." }, { status: 400 });
  if (!["relevance", "price", "unit_price", "discount", "nearest"].includes(sort)) return NextResponse.json({ error: "Ordinamento non valido." }, { status: 400 });
  const params = new URLSearchParams({ query, limit: String(limit), sort });
  if (city) params.set("city", city);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch("https://www.prezzinvista.it/api/v1/offers?" + params.toString(), {
      headers: { Accept: "application/json", "User-Agent": "PortaleItalia/1.0 (+https://prezzospesa.it)" },
      signal: controller.signal,
      cache: "no-store"
    });
    const data = await response.json();
    if (!response.ok) return NextResponse.json({ error: data?.error?.message || "Il servizio offerte non è disponibile in questo momento." }, { status: response.status === 429 ? 503 : response.status });
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Non riesco a raggiungere Prezzi in Vista. Riprova tra poco." }, { status: 503 });
  } finally { clearTimeout(timeout); }
}
