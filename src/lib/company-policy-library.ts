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
  }
];

export function getCompanyPolicyReferences(providerId?: string | null) {
  return providerId ? COMPANY_POLICY_LIBRARY.filter(item => item.providerId === providerId) : [];
}
