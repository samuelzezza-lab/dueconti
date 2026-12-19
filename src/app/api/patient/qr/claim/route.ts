import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function retired() {
  return NextResponse.json(
    { error: "Il flusso QR paziente è stato ritirato. Usa la funzione PDF paziente." },
    {
      status: 410,
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}

export async function POST() { return retired(); }
