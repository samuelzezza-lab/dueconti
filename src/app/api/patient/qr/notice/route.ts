import { NextResponse } from "next/server";
import { getConfiguredPatientNotice } from "@/server/medora/patient-notice";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const notice = getConfiguredPatientNotice(process.env);
  if (!notice) {
    return NextResponse.json(
      { error: "Informativa del titolare non ancora configurata. Contatta lo studio e non proseguire." },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store, max-age=0",
          "Referrer-Policy": "no-referrer",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  }
  return NextResponse.json(notice, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
