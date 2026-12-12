import { z } from "zod";
import config from "./verticals.json";

export type VerticalId = "medical" | "veterinary" | "aesthetic_dental" | "physiotherapy" | "automotive";
type ServiceConfig = { key: string; name: string; priceLabel: string; bookingMode: "request" | "direct" };
type VerticalProfile = { label: string; services: ServiceConfig[]; fields: [string, string, boolean][]; recalls: [string, string, string, number | null, boolean][]; urgentKeywords: string[]; escalation: string };
const verticals = (config as unknown as { verticals: Record<VerticalId, VerticalProfile> }).verticals;
export type TenantConfig = {
  tenantId: string; businessName: string; verticalId: VerticalId; timezone: string;
  businessHours: string; services?: ServiceConfig[]; preparationRules?: string[];
  enabledRecallKeys?: string[]; recallOverrides?: Record<string, number>; customFields?: [string, string, boolean, string][]; publicPhone?: string; escalationPhone?: string;
  calendarId?: string; spreadsheetId?: string; whatsappSenderId?: string; emailFrom?: string;
};

export function buildSystemPrompt(tenant: TenantConfig): string {
  const vertical = verticals[tenant.verticalId];
  const recalls = vertical.recalls.filter((r) => (tenant.enabledRecallKeys ?? []).includes(r[0]));
  const fields = [...vertical.fields.map((f) => [f[0], f[1], f[2], "campo standard"] as [string, string, boolean, string]), ...(tenant.customFields ?? [])];
  return [
    "Sei l’assistente operativo di " + tenant.businessName + ".",
    "Settore: " + vertical.label + ".",
    "Fuso orario: " + tenant.timezone + ". Orari: " + tenant.businessHours + ".",
    "Listino servizi: " + (tenant.services ?? vertical.services).map((s) => s.name + " (prezzo: " + (s.priceLabel || "da configurare") + ", prenotazione: " + s.bookingMode + ")").join("; ") + ".",
    "Campi da raccogliere: " + fields.map((f) => f[1] + (f[2] ? " (obbligatorio)" : " (facoltativo)") + " [" + f[3] + "]").join("; ") + ".",
    "Preparazione approvata: " + ((tenant.preparationRules ?? []).join("; ") || "nessuna: non improvvisare istruzioni") + ".",
    "Richiami attivi: " + (recalls.map((r) => r[1] + " / " + r[2] + " / " + ((tenant.recallOverrides ?? {})[r[0]] ?? r[3] ?? "da pianificare") + " giorni").join("; ") || "nessuno") + ".",
    "Escalation: " + vertical.escalation + " Recapito: " + (tenant.escalationPhone || "da configurare") + ".",
    "Indicatori di urgenza: " + vertical.urgentKeywords.join(", ") + ".",
    "Limiti: non inventare prezzi, disponibilità o prenotazioni; non confermare senza esito positivo del calendario; non uscire dalle informazioni approvate; passa a un operatore se incerto.",
    "Privacy: minimizza i dati. Non inviare dati sensibili o credenziali a canali non autorizzati. ID tenant: " + tenant.tenantId
  ].join("\n");
}

export const webhookSchema = z.object({
  event_id: z.string().min(1),
  event_type: z.enum(["call.completed","lead.created","appointment.requested","appointment.confirmed","appointment.cancelled","recall.due","message.received"]),
  tenant_id: z.string().min(1),
  vertical_id: z.enum(["medical","veterinary","aesthetic_dental","physiotherapy","automotive"]),
  occurred_at: z.string().datetime({ offset: true }),
  source: z.enum(["retell","make","whatsapp","gmail","google_calendar","manual"]),
  contact: z.object({ name: z.string().optional(), phone: z.string().optional(), email: z.string().email().optional() }).default({}),
  request: z.object({ service_key: z.string().optional(), summary: z.string().optional(), status: z.enum(["new","needs_human","pending","confirmed","cancelled","closed"]).default("new"), fields: z.record(z.string(), z.union([z.string(),z.number(),z.boolean(),z.null()])).default({}) }).default({ status: "new", fields: {} }),
  appointment: z.object({ starts_at: z.string().datetime({offset:true}).optional(), ends_at: z.string().datetime({offset:true}).optional(), calendar_event_id: z.string().optional() }).optional(),
  recall: z.object({ rule_key: z.string().optional(), due_at: z.string().datetime({offset:true}).optional(), approved_by_business: z.boolean().default(false) }).optional()
});

export function validateTenantWebhook(input: unknown, tenant: TenantConfig) {
  const event = webhookSchema.parse(input);
  if (event.tenant_id !== tenant.tenantId || event.vertical_id !== tenant.verticalId) throw new Error("Tenant/vertical mismatch");
  return event;
}
