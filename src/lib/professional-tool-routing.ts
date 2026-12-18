export type ProfessionalToolAction = "quote" | "agenda" | "contacts" | "document" | "chat";

/** Resolve a visible tool title to the real workspace destination. */
export function getProfessionalToolAction(title: string): ProfessionalToolAction {
  const normalized = title.trim().toLocaleLowerCase("it-IT");
  if (normalized.includes("preventiv")) return "quote";
  if (/agenda|scadenz|manutenz/.test(normalized)) return "agenda";
  if (/client|contatt|scheda cliente/.test(normalized)) return "contacts";
  if (/document|rapporto|relazione|report|checklist|comunicaz|scheda|sintesi|riepilogo/.test(normalized)) return "document";
  return "chat";
}
