export type ProfessionalToolAction = "quote" | "agenda" | "contacts" | "document" | "chat";

/** Resolve a visible tool title to the real workspace destination. */
export function getProfessionalToolAction(title: string): ProfessionalToolAction {
  const normalized = title.trim().toLocaleLowerCase("it-IT");
  if (normalized.includes("preventiv")) return "quote";
  if (/agenda|scadenz|manutenz|visite|prenotazion|colloqui|turni/.test(normalized)) return "agenda";
  // Customer and property records belong in the address book, not the document builder.
  if (/^clienti$|^contatti$|scheda cliente|clienti e proprietari|ospiti/.test(normalized)) return "contacts";
  // A customer-facing document is still a document, not the CRM address book.
  if (/document|rapporto|relazione|report|checklist|comunicaz|sintesi|riepilogo|scheda immobile|annuncio immobiliare|magazzino|inventario|scorte|menu|onboarding|candidature|formazione/.test(normalized)) return "document";
  if (/scheda/.test(normalized)) return "document";
  return "chat";
}
