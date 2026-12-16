export type CompanyPolicyReference = {
  id: string;
  providerId: string;
  company: string;
  title: string;
  authority: string;
  url: string;
  checkedAt: string;
  scope: string;
  caveat: string;
};

// Solo pagine aziendali ufficiali individuate e verificate il 14 dicembre 2026.
// Le condizioni tariffarie possono cambiare: la pagina ufficiale e il biglietto
// effettivamente acquistato prevalgono su qualsiasi riassunto del bot.
export const COMPANY_POLICY_LIBRARY: CompanyPolicyReference[] = [
  {
    id:"trenitalia-refunds", providerId:"trenitalia", company:"Trenitalia",
    title:"Rimborsi Trenitalia", authority:"Trenitalia",
    url:"https://www.trenitalia.com/it/informazioni/la-guida-del-viaggiatore/i-rimborsi.html",
    checkedAt:"2026-12-14",
    scope:"Rimborso totale o parziale, sciopero, soppressione, rinuncia al viaggio, canali e termini di richiesta.",
    caveat:"Verificare servizio, titolo, tariffa, modalità di acquisto e singolo contratto. Le regole dei biglietti singoli non si applicano automaticamente ad abbonamenti, carnet o pass."
  },
  {
    id:"trenitalia-delay", providerId:"trenitalia", company:"Trenitalia",
    title:"Indennità per ritardo", authority:"Trenitalia",
    url:"https://www.trenitalia.com/it/informazioni/la-guida-del-viaggiatore/indennita-per-ritardo.html",
    checkedAt:"2026-12-14",
    scope:"Bonus e indennità per ritardi all'arrivo, soglie, modalità di erogazione e richiesta.",
    caveat:"Non confondere bonus commerciale e indennità monetaria. Verificare servizio, soglia minima, biglietto cumulativo e cause escluse."
  },
  {
    id:"italo-support", providerId:"italo", company:"Italo",
    title:"Assistenza e condizioni di viaggio Italo", authority:"Italo",
    url:"https://www.italotreno.com/it/contatti-supporto",
    checkedAt:"2026-12-14",
    scope:"Canali di assistenza e indicazioni sulle connessioni e sui titoli emessi da operatori differenti.",
    caveat:"Le condizioni di rimborso dipendono dalla tariffa e dal biglietto. Per titoli separati occorre rivolgersi ai rispettivi operatori."
  },
  {
    id:"ryanair-disruption", providerId:"ryanair", company:"Ryanair",
    title:"Rimborso in caso di interruzione del volo", authority:"Ryanair Help Centre",
    url:"https://help.ryanair.com/hc/it/articles/26466741693841-Come-posso-richiedere-un-rimborso-in-caso-di-interruzione-volo",
    checkedAt:"2026-12-14",
    scope:"Opzioni indicate in caso di cancellazione, ritardo o modifica del volo: rimborso, cambio o volo alternativo.",
    caveat:"Il percorso varia in base alla prenotazione e all'eventuale intermediario. I diritti previsti dal Regolamento 261/2004 restano distinti dalle condizioni tariffarie."
  },
  {
    id:"ryanair-policy", providerId:"ryanair", company:"Ryanair",
    title:"Politica di rimborso", authority:"Ryanair Help Centre",
    url:"https://help.ryanair.com/hc/it/articles/12896766243857-Politica-di-rimborso",
    checkedAt:"2026-12-14",
    scope:"Regole aziendali per biglietti non utilizzati e casi di cancellazione, disservizio o negato imbarco.",
    caveat:"La regola aziendale sui biglietti volontariamente non utilizzati non elimina i diritti inderogabili previsti dalla normativa applicabile."
  },
  {
    id:"easyjet-passenger-rights", providerId:"easyjet", company:"easyJet",
    title:"Diritti del passeggero per ritardi, cancellazioni e negato imbarco", authority:"easyJet",
    url:"https://www.easyjet.com/it/termini-e-condizioni/notice-of-rights-for-flight-delays-and-cancellations",
    checkedAt:"2026-12-14",
    scope:"Informazioni su compensazione, rimborso o riprotezione, assistenza e spese ragionevoli.",
    caveat:"Applicare la normativa in base a tratta, orari, preavviso e causa del disservizio; verificare sempre il testo aggiornato."
  },
  {
    id:"ita-refunds", providerId:"ita-airways", company:"ITA Airways",
    title:"Rimborsi dei biglietti", authority:"ITA Airways",
    url:"https://www.ita-airways.com/xx/it/manage-my-bookings/manage/cancellation-and-refund/refund",
    checkedAt:"2026-12-14",
    scope:"Richiesta di rimborso tramite gestione prenotazione o modulo, inclusi alcuni casi di irregolarità del volo.",
    caveat:"Per tariffe non rimborsabili e rinunce volontarie possono valere condizioni differenti; verificare tariffa, canale di acquisto e circostanza."
  },
  {
    id:"lufthansa-refunds", providerId:"lufthansa", company:"Lufthansa",
    title:"Rimborsi dei biglietti", authority:"Lufthansa",
    url:"https://www.lufthansa.com/it/it/refund.html",
    checkedAt:"2026-12-14",
    scope:"Richiesta di rimborso, gestione prenotazione, condizioni per cancellazioni e biglietti parzialmente utilizzati.",
    caveat:"La rimborsabilità dipende dalla tariffa e dal motivo della richiesta; per prenotazioni tramite agenzia può essere necessario rivolgersi all'emittente."
  },
  {
    id:"vueling-cancelled-flight", providerId:"vueling", company:"Vueling",
    title:"Voli cancellati: rimborso o trasporto alternativo", authority:"Vueling",
    url:"https://help.vueling.com/hc/it/articles/23136450765841-Voli-cancellati",
    checkedAt:"2026-12-14",
    scope:"Opzioni di rimborso o trasferimento alternativo e informazioni sulla compensazione in caso di cancellazione.",
    caveat:"Verificare il motivo della cancellazione, l'avviso ricevuto, la prenotazione e le circostanze eccezionali."
  },
  {
    id:"volotea-legal-conditions", providerId:"volotea", company:"Volotea",
    title:"Condizioni legali e restituzione del prezzo", authority:"Volotea",
    url:"https://www.volotea.com/it/condizioni-legali/",
    checkedAt:"2026-12-14",
    scope:"Condizioni tariffarie, rimborsi, crediti, modifiche e diritti in caso di disservizio.",
    caveat:"Le condizioni di tariffa e servizi aggiuntivi non possono limitare i diritti inderogabili previsti dal Regolamento (CE) 261/2004."
  },
  {
    id:"tim-complaints", providerId:"tim", company:"TIM",
    title:"Come inoltrare un reclamo", authority:"TIM",
    url:"https://www.tim.it/assistenza/per-la-tua-linea/inoltro-reclami",
    checkedAt:"2026-12-14",
    scope:"Canali ufficiali per segnalazioni e reclami su linea fissa e mobile e tracciamento delle pratiche.",
    caveat:"Per termini di risposta e indennizzi verificare la Carta dei Servizi e le condizioni applicabili al servizio e alla data del reclamo."
  },

  {
    id:"air-france-passenger-rights", providerId:"air-france", company:"Air France",
    title:"Assistenza e indennizzo in caso di disservizio", authority:"Air France",
    url:"https://wwws.airfrance.it/information/legal/assistance-et-indemnisation",
    checkedAt:"2026-12-14",
    scope:"Diritti in caso di cancellazione, ritardo, negato imbarco, assistenza, spese e declassamento.",
    caveat:"La pagina consultata riporta un aggiornamento editoriale precedente; verificare sempre il Regolamento CE 261/2004 e le condizioni valide alla data del volo."
  },
  {
    id:"klm-cancel-refund", providerId:"klm", company:"KLM",
    title:"Annullare un volo, rimborsi e indennizzi", authority:"KLM",
    url:"https://www.klm.it/information/manage-booking/cancel-flight",
    checkedAt:"2026-12-14",
    scope:"Gestione prenotazione, opzioni di rimborso, condizioni tariffarie e voli cancellati.",
    caveat:"Il rimborso volontario dipende da tratta, classe e tipo di biglietto; per acquisti tramite agenzia contattare l'emittente."
  },
  {
    id:"iberia-changes-refunds", providerId:"iberia", company:"Iberia",
    title:"Cambio volo e rimborso dei biglietti", authority:"Iberia",
    url:"https://www.iberia.com/it/cambi-e-rimborsi/",
    checkedAt:"2026-12-14",
    scope:"Gestione online di modifiche e rimborsi, condizioni tariffarie, tasse aeroportuali e tracciamento delle richieste.",
    caveat:"La pagina distingue rimborsi volontari da disservizi operativi. La tariffa e il canale d'acquisto determinano le opzioni."
  },
  {
    id:"british-airways-disruption", providerId:"british-airways", company:"British Airways",
    title:"Ritardi, cancellazioni e rimborsi", authority:"British Airways",
    url:"https://www.britishairways.com/content/it/it/information/delayed-or-cancelled-flights",
    checkedAt:"2026-12-14",
    scope:"Opzioni per ritardi, cancellazioni, spese ragionevoli, rimborsi e compensazione.",
    caveat:"Verificare il vettore operativo, la prenotazione, il motivo del disservizio e l'ambito del Regolamento CE 261/2004."
  },
];

export function getCompanyPolicyReferences(providerId?: string | null) {
  return providerId ? COMPANY_POLICY_LIBRARY.filter(item => item.providerId === providerId) : [];
}
