export type ProfessionalTemplate = {
  id: string;
  label: string;
  description: string;
  fields: Array<{ id: string; label: string; placeholder: string }>;
};

const sharedFields = [
  { id: "date", label: "Data", placeholder: "Data del documento o dell'attività" },
  { id: "client", label: "Cliente / destinatario", placeholder: "Nome o ragione sociale, se necessario" },
  { id: "context", label: "Contesto e richiesta", placeholder: "Descrivi la richiesta, il problema o l'obiettivo..." },
  { id: "activities", label: "Attività, dati o contenuto", placeholder: "Inserisci fatti, misure, lavorazioni o informazioni disponibili..." },
  { id: "materials", label: "Materiali / allegati", placeholder: "Elenca materiali, riferimenti o allegati; lascia vuoto se non applicabile" },
  { id: "next", label: "Esito e prossimi passi", placeholder: "Esito, azioni successive, scadenze da confermare..." },
];

const templates: Record<string, ProfessionalTemplate[]> = {
  health: [
    { id: "clinical-summary", label: "Riepilogo documentale", description: "Sintesi amministrativa o documentale da revisionare", fields: sharedFields.filter((f) => f.id !== "materials") },
    { id: "patient-letter", label: "Comunicazione al paziente", description: "Bozza chiara e accessibile, senza nuove indicazioni cliniche", fields: [sharedFields[0], sharedFields[1], sharedFields[2], { id: "message", label: "Testo da comunicare", placeholder: "Inserisci esclusivamente indicazioni già approvate dal professionista..." }, sharedFields[5]] },
    { id: "practice-checklist", label: "Checklist pratica", description: "Elementi presenti, mancanti e da verificare", fields: [sharedFields[0], sharedFields[1], sharedFields[2], sharedFields[3], sharedFields[5]] },
  ],
  finance: [
    { id: "client-letter", label: "Comunicazione cliente", description: "Richiesta documenti o aggiornamento amministrativo", fields: [sharedFields[0], sharedFields[1], sharedFields[2], { id: "message", label: "Informazioni da comunicare", placeholder: "Inserisci dati e richieste già verificati..." }, sharedFields[5]] },
    { id: "accounting-summary", label: "Riepilogo contabile", description: "Sintesi dei dati forniti, senza attestazioni fiscali", fields: [sharedFields[0], sharedFields[1], sharedFields[2], sharedFields[3], sharedFields[5]] },
    { id: "document-checklist", label: "Checklist documentale", description: "Documenti ricevuti, mancanti e da verificare", fields: [sharedFields[0], sharedFields[1], sharedFields[2], sharedFields[4], sharedFields[5]] },
  ],
  electric: [
    { id: "work-report", label: "Rapporto di intervento", description: "Richiesta, verifiche dichiarate, attività e materiali", fields: sharedFields },
    { id: "technical-relation", label: "Relazione tecnica preliminare", description: "Osservazioni e dati da validare sul posto", fields: sharedFields },
    { id: "maintenance-checklist", label: "Checklist manutenzione", description: "Attività pianificate e verifiche da documentare", fields: sharedFields.filter((f) => f.id !== "client") },
  ],
  plumbing: [
    { id: "work-report", label: "Rapporto di intervento", description: "Richiesta, verifiche dichiarate, attività e materiali", fields: sharedFields },
    { id: "technical-relation", label: "Relazione tecnica preliminare", description: "Osservazioni e dati da validare sul posto", fields: sharedFields },
    { id: "maintenance-checklist", label: "Checklist manutenzione", description: "Attività pianificate e verifiche da documentare", fields: sharedFields.filter((f) => f.id !== "client") },
  ],
  legal: [
    { id: "client-letter", label: "Comunicazione cliente", description: "Bozza redazionale da verificare dal professionista", fields: [sharedFields[0], sharedFields[1], sharedFields[2], { id: "message", label: "Punti da comunicare", placeholder: "Inserisci fatti e istruzioni già verificati..." }, sharedFields[5]] },
    { id: "case-summary", label: "Riepilogo pratica", description: "Separazione tra fatti, documenti e punti aperti", fields: [sharedFields[0], sharedFields[1], sharedFields[2], sharedFields[3], sharedFields[4], sharedFields[5]] },
    { id: "document-checklist", label: "Checklist documentale", description: "Elenco di elementi forniti e mancanti", fields: [sharedFields[0], sharedFields[1], sharedFields[2], sharedFields[4], sharedFields[5]] },
  ],
  construction: [
    { id: "site-report", label: "Rapporto di cantiere", description: "Attività, risorse, criticità e prossimi passi", fields: sharedFields },
    { id: "technical-relation", label: "Relazione tecnica preliminare", description: "Osservazioni e dati da validare", fields: sharedFields },
    { id: "work-checklist", label: "Checklist lavori", description: "Attività, responsabilità e controlli da documentare", fields: sharedFields.filter((f) => f.id !== "materials") },
  ],
  automotive: [
    { id: "work-report", label: "Rapporto officina", description: "Segnalazione, verifiche, interventi e ricambi", fields: sharedFields },
    { id: "vehicle-sheet", label: "Scheda veicolo", description: "Dati veicolo e storico dichiarato", fields: [sharedFields[0], sharedFields[1], sharedFields[2], sharedFields[3], sharedFields[4], sharedFields[5]] },
    { id: "customer-acceptance", label: "Scheda accettazione", description: "Richiesta cliente e stato iniziale riferito", fields: [sharedFields[0], sharedFields[1], sharedFields[2], sharedFields[3], sharedFields[5]] },
  ],
  real_estate: [
    { id: "property-sheet", label: "Scheda immobile", description: "Caratteristiche e documenti dichiarati, con verifiche ancora da fare", fields: [sharedFields[0], sharedFields[1], sharedFields[2], sharedFields[3], sharedFields[4], sharedFields[5]] },
    { id: "property-listing", label: "Bozza annuncio immobiliare", description: "Descrizione basata solo su caratteristiche fornite e verificate", fields: [sharedFields[0], sharedFields[2], sharedFields[3], sharedFields[4], sharedFields[5]] },
    { id: "viewing-follow-up", label: "Riepilogo visita", description: "Richieste, osservazioni e prossimi passi senza attestazioni tecniche", fields: [sharedFields[0], sharedFields[1], sharedFields[2], sharedFields[3], sharedFields[5]] },
  ],
  logistics: [
    { id: "shipment-report", label: "Rapporto spedizione", description: "Dati di spedizione, stato dichiarato e anomalie da verificare", fields: sharedFields },
    { id: "loading-checklist", label: "Checklist carico", description: "Controlli operativi da completare e documentare", fields: [sharedFields[0], sharedFields[2], sharedFields[3], sharedFields[4], sharedFields[5]] },
    { id: "delivery-report", label: "Rapporto consegna", description: "Esito dichiarato, riserve e documentazione allegata", fields: [sharedFields[0], sharedFields[1], sharedFields[2], sharedFields[3], sharedFields[4], sharedFields[5]] },
  ],
  hospitality: [
    { id: "booking-summary", label: "Riepilogo prenotazione", description: "Riepilogo di richiesta e dettagli da confermare, non una conferma automatica", fields: [sharedFields[0], sharedFields[1], sharedFields[2], sharedFields[3], sharedFields[5]] },
    { id: "guest-message", label: "Comunicazione ospite", description: "Bozza di messaggio con informazioni e condizioni verificate", fields: [sharedFields[0], sharedFields[1], sharedFields[2], { id: "message", label: "Informazioni approvate", placeholder: "Inserisci solo disponibilità, orari e condizioni già confermati..." }, sharedFields[5]] },
    { id: "menu-review", label: "Scheda menu e ingredienti", description: "Organizza ingredienti dichiarati; allergeni solo da schede approvate", fields: [sharedFields[0], sharedFields[2], sharedFields[3], sharedFields[4], sharedFields[5]] },
  ],
  hr: [
    { id: "job-posting", label: "Bozza annuncio di lavoro", description: "Descrizione del ruolo e requisiti definiti dall'organizzazione", fields: [sharedFields[0], sharedFields[2], sharedFields[3], sharedFields[5]] },
    { id: "onboarding-plan", label: "Piano di onboarding", description: "Attività, referenti e scadenze per l'inserimento", fields: sharedFields },
    { id: "training-plan", label: "Piano formazione e scadenze", description: "Organizzazione della formazione e delle attività richieste", fields: [sharedFields[0], sharedFields[1], sharedFields[2], sharedFields[3], sharedFields[5]] },
  ],
  other: [
    { id: "client-letter", label: "Comunicazione cliente", description: "Email o lettera professionale", fields: [sharedFields[0], sharedFields[1], sharedFields[2], { id: "message", label: "Messaggio", placeholder: "Inserisci i punti da comunicare..." }, sharedFields[5]] },
    { id: "project-report", label: "Rapporto attività", description: "Attività svolte, stato e prossimi passi", fields: sharedFields },
    { id: "task-checklist", label: "Checklist operativa", description: "Attività e punti da verificare", fields: [sharedFields[0], sharedFields[1], sharedFields[2], sharedFields[3], sharedFields[5]] },
  ],
};

export function getProfessionalTemplates(sectorId: string): ProfessionalTemplate[] {
  return templates[sectorId] ?? templates.other;
}

export function buildProfessionalDraftPrompt(input: {
  sector: string;
  profession: string;
  template: ProfessionalTemplate;
  values: Record<string, string>;
}): string {
  const values = input.template.fields
    .map((field) => field.label + ": " + (input.values[field.id]?.trim() || "Non fornito"))
    .join("\n");
  return [
    "Prepara una BOZZA strutturata usando il modello professionale selezionato.",
    "Settore: " + input.sector,
    "Professione: " + input.profession,
    "Tipo documento: " + input.template.label,
    "Descrizione modello: " + input.template.description,
    "",
    values,
    "",
    "Regole obbligatorie: usa solo i dati forniti; non inventare nomi, date, misure, prezzi, quantità, riferimenti normativi o conclusioni. Segnala chiaramente campi mancanti e verifiche necessarie. Distingui fatti, dichiarazioni e ipotesi. Non attestare conformità, sicurezza, validità fiscale/legale o appropriatezza clinica. Non aggiungere diagnosi, terapie o prescrizioni. Restituisci un documento ordinato con titolo, dati identificativi disponibili, sezioni pertinenti e una sezione finale 'Da verificare prima dell'utilizzo'. È una bozza da revisionare dal professionista.",
  ].join("\n");
}

export function buildProfessionalDraftText(input: {
  sector: string;
  profession: string;
  template: ProfessionalTemplate;
  values: Record<string, string>;
}): string {
  return [
    input.template.label,
    "Settore: " + input.sector,
    "Professione: " + input.profession,
    "",
    ...input.template.fields.map((field) => field.label + ": " + (input.values[field.id]?.trim() || "Non fornito")),
    "",
    "BOZZA NON VALIDATA. Verificare dati, contenuti, obblighi e condizioni prima dell'utilizzo.",
  ].join("\n");
}
