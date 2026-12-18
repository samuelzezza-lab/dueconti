import { describe, expect, it } from "vitest";
import { getProfessionalToolAction } from "./professional-tool-routing";

describe("getProfessionalToolAction", () => {
  it.each([
    ["Preventivi", "quote"],
    ["Preventivi lavori", "quote"],
    ["Agenda", "agenda"],
    ["Scadenziario", "agenda"],
    ["Manutenzioni", "agenda"],
    ["Clienti", "contacts"],
    ["Contatti", "contacts"],
    ["Scheda cliente", "contacts"],
    ["Documenti AI", "document"],
    ["Rapporto intervento", "document"],
    ["Checklist pratica", "document"],
    ["Analisi foto", "chat"],
    ["Lista materiali", "chat"],
    ["Gestione visite", "agenda"],
    ["Prenotazioni e ospiti", "agenda"],
    ["Turni del personale", "agenda"],
    ["Colloqui e agenda", "agenda"],
    ["Clienti e proprietari", "contacts"],
    ["Scheda immobile", "document"],
    ["Annuncio immobiliare", "document"],
    ["Documenti del personale", "document"],
    ["Magazzino e inventario", "document"],
    ["Gestione spedizioni", "agenda"],
    ["Pianificazione viaggi", "document"],
    ["Check-in e check-out", "agenda"],
    ["Manutenzione flotta", "agenda"],
    ["Formazione e scadenze", "agenda"],
    ["Gestione locazioni", "contacts"],
    ["Scheda veicolo", "contacts"],
    ["Scheda impianto", "contacts"],
    ["Accettazione", "contacts"],
    ["Scorte e fornitori", "contacts"],
    ["Menu e offerte", "document"],
    ["Checklist carico", "document"],
    ["Rapporto consegna", "document"],
    ["Analisi file", "document"],
    ["Computo materiali", "document"],
  ] as const)("routes %s to %s", (title, expected) => {
    expect(getProfessionalToolAction(title)).toBe(expected);
  });

  it("trims and normalizes titles before routing", () => {
    expect(getProfessionalToolAction("  AGENDA  ")).toBe("agenda");
  });

  it("does not mistake a customer document for the CRM contact list", () => {
    expect(getProfessionalToolAction("Documenti clienti")).toBe("document");
  });
});
