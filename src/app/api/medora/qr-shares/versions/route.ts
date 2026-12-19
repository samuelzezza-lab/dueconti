import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function retired() {
  return NextResponse.json(
    { error: "Il flusso QR è stato ritirato. Usa la funzione PDF paziente." },
    { status: 410, headers },
  );
}

export async function GET() { return retired(); }
export async function POST() { return retired(); }
