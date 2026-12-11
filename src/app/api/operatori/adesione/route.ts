import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  categoria: z.enum(["sanita","dentisti","veterinari","auto","casa","energia"]),
  nome_attivita: z.string().trim().min(2).max(160),
  ragione_sociale: z.string().trim().max(180).optional().default(""),
  partita_iva: z.string().trim().max(16).optional().default(""),
  referente: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  telefono: z.string().trim().max(40).optional().default(""),
  sito_web: z.string().trim().max(500).optional().default(""),
  comune: z.string().trim().min(2).max(100),
  provincia: z.string().trim().max(80).optional().default(""),
  indirizzo: z.string().trim().max(220).optional().default(""),
  servizi_offerti: z.string().trim().min(10).max(3000),
  url_listino: z.string().trim().max(500).optional().default(""),
  url_feed: z.string().trim().max(500).optional().default(""),
  note_licenza: z.string().trim().max(1500).optional().default(""),
  dichiara_titolo_dati: z.literal("true"),
  consente_contatto: z.literal("true"),
  fax: z.string().max(0).optional().default(""),
});

function privacyConfigurationReady() {
  const controller=process.env.OPERATOR_PRIVACY_CONTROLLER?.trim();
  const contact=process.env.OPERATOR_PRIVACY_CONTACT?.trim();
  const retention=Number(process.env.OPERATOR_PRIVACY_RETENTION_MONTHS||"");
  return Boolean(controller && contact && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) && Number.isInteger(retention) && retention>=1 && retention<=60);
}
function validOptionalUrl(value: string) {
  if (!value) return true;
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:"; } catch { return false; }
}

export async function POST(request: NextRequest) {
  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 16 * 1024) return NextResponse.json({error:"Richiesta troppo grande."},{status:413});
    if (!privacyConfigurationReady()) return NextResponse.json({error:"La raccolta candidature non è ancora attiva: informativa privacy non completata."},{status:503});
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({error:"Controlla i campi obbligatori e gli indirizzi web inseriti."},{status:400});
    const data = parsed.data;
    if (![data.sito_web,data.url_listino,data.url_feed].every(validOptionalUrl)) return NextResponse.json({error:"Gli indirizzi web devono iniziare con http:// o https://."},{status:400});
    if (data.partita_iva && !/^\d{11}$/.test(data.partita_iva)) return NextResponse.json({error:"La Partita IVA deve contenere 11 cifre."},{status:400});
    const base = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!base || !key) return NextResponse.json({error:"Il servizio di adesione non è ancora configurato."},{status:503});

    const email = data.email.toLowerCase();
    const recentUrl = new URL(base + "/rest/v1/richieste_adesione_operatori");
    recentUrl.searchParams.set("select","id");
    recentUrl.searchParams.set("email","eq."+email);
    recentUrl.searchParams.set("created_at","gt."+new Date(Date.now()-10*60*1000).toISOString());
    recentUrl.searchParams.set("limit","1");
    const headers = {apikey:key,authorization:"Bearer "+key};
    const recent = await fetch(recentUrl,{headers,cache:"no-store",signal:AbortSignal.timeout(7000)});
    if (!recent.ok) throw new Error("Impossibile verificare il limite di invio.");
    if ((await recent.json() as unknown[]).length) return NextResponse.json({error:"Hai già inviato una candidatura con questa email. Attendi qualche minuto prima di riprovare."},{status:429});

    const insert = await fetch(base + "/rest/v1/richieste_adesione_operatori",{
      method:"POST",
      headers:{...headers,"content-type":"application/json",prefer:"return=minimal"},
      body:JSON.stringify({
        categoria:data.categoria,nome_attivita:data.nome_attivita,ragione_sociale:data.ragione_sociale || null,
        partita_iva:data.partita_iva || null,referente:data.referente,email,telefono:data.telefono || null,
        sito_web:data.sito_web || null,comune:data.comune,provincia:data.provincia || null,indirizzo:data.indirizzo || null,
        servizi_offerti:data.servizi_offerti,url_listino:data.url_listino || null,url_feed:data.url_feed || null,
        note_licenza:data.note_licenza || null,dichiara_titolo_dati:true,consente_contatto:true
      }),
      cache:"no-store",
      signal:AbortSignal.timeout(10000),
    });
    if (!insert.ok) throw new Error("Invio non riuscito: database "+insert.status);
    return NextResponse.json({ok:true},{status:201});
  } catch {
    return NextResponse.json({error:"Invio temporaneamente non disponibile. Riprova più tardi."},{status:503});
  }
}
