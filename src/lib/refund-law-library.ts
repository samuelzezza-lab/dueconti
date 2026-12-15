export type RefundLawReference = {
  id: string;
  title: string;
  authority: string;
  legalBasis: string;
  url: string;
  topics: string[];
  principle: string;
  caveat: string;
  checkedAt: string;
};

// Indice iniziale di fonti primarie e autorità. I testi ufficiali restano la fonte
// prevalente: le regole dipendono da date, contratto, settore ed eccezioni.
export const REFUND_LAW_LIBRARY: RefundLawReference[] = [
  {
    id:"consumer-code",
    title:"Codice del consumo — testo vigente",
    authority:"Normattiva",
    legalBasis:"D.Lgs. 6 settembre 2005, n. 206, testo consolidato",
    url:"https://www.normattiva.it/eli/id/2005/10/08/005G0232/CONSOLIDATED",
    topics:["ecommerce","subscriptions","consumer","warranty","services","events"],
    principle:"È la fonte quadro italiana per i rapporti tra consumatori e professionisti: contratti a distanza, recesso, garanzia legale, pratiche commerciali e rimedi.",
    caveat:"Non esiste un diritto universale al rimborso per ogni acquisto: vanno individuati tipo di contratto, eccezioni, disciplina speciale e versione vigente alla data del fatto.",
    checkedAt:"2026-12-14"
  },
  {
    id:"distance-withdrawal",
    title:"Direttiva sui diritti dei consumatori — recesso e restituzione dei pagamenti",
    authority:"EUR-Lex",
    legalBasis:"Direttiva 2011/83/UE, artt. 9, 13 e 16; attuazione nel Codice del consumo",
    url:"https://eur-lex.europa.eu/eli/dir/2011/83/oj/eng",
    topics:["ecommerce","subscriptions","digital-content","distance-contract"],
    principle:"Disciplina il recesso nei contratti a distanza e gli obblighi di rimborso del professionista quando il recesso è esercitabile.",
    caveat:"Esistono esclusioni e casi in cui il diritto si perde o cambia, tra cui varie prestazioni con data specifica, beni personalizzati e contenuti digitali alle condizioni di legge. Non applicare automaticamente il termine di 14 giorni a ogni acquisto.",
    checkedAt:"2026-12-14"
  },
  {
    id:"goods-conformity",
    title:"Vendita di beni e garanzia di conformità",
    authority:"EUR-Lex",
    legalBasis:"Direttiva (UE) 2019/771; recepimento italiano nel Codice del consumo",
    url:"https://eur-lex.europa.eu/eli/dir/2019/771/oj",
    topics:["warranty","ecommerce-defect","ecommerce-wrong","price-reduction"],
    principle:"Per i beni non conformi sono previsti rimedi graduati, tra cui riparazione o sostituzione e, alle condizioni di legge, riduzione del prezzo o risoluzione del contratto.",
    caveat:"Il rimborso immediato non è sempre il primo rimedio: valutare gravità, possibilità, tempi, proporzionalità e presupposti della risoluzione.",
    checkedAt:"2026-12-14"
  },
  {
    id:"civil-sale-warranty",
    title:"Codice civile — garanzia per i vizi della cosa venduta",
    authority:"Normattiva",
    legalBasis:"Regio decreto 16 marzo 1942, n. 262, artt. 1490 e 1492",
    url:"https://www.normattiva.it/atto/caricaDettaglioAtto?atto.articolo.numero=1490&atto.articolo.sottoArticolo=1&atto.articolo.tipoArticolo=2&atto.codiceRedazionale=042U0262&atto.dataPubblicazioneGazzetta=1942-04-04",
    topics:["warranty","business-to-business","civil-sale"],
    principle:"Prevede la garanzia del venditore per i vizi rilevanti e, nei casi disciplinati, la scelta tra risoluzione e riduzione del prezzo.",
    caveat:"Nei rapporti con un consumatore prevale la disciplina speciale del Codice del consumo; termini e presupposti civilistici non vanno trasferiti automaticamente.",
    checkedAt:"2026-12-14"
  },
  {
    id:"air-passengers",
    title:"Diritti dei passeggeri aerei",
    authority:"EUR-Lex",
    legalBasis:"Regolamento (CE) n. 261/2004, in particolare artt. 5, 7, 8 e 9",
    url:"https://eur-lex.europa.eu/eli/reg/2004/261/oj?locale=it",
    topics:["flight-delay","flight-cancel","flight-overbook","flight-reroute","flight-baggage-lost","flight-baggage-damage","flight-baggage-delay"],
    principle:"Regola assistenza, scelta tra rimborso e riprotezione e compensazione pecuniaria in specifiche ipotesi di cancellazione, ritardo e negato imbarco.",
    caveat:"Verificare ambito geografico, vettore operativo, ritardo all'arrivo, preavviso, riprotezione e circostanze eccezionali. Rimborso del biglietto e compensazione sono diritti distinti.",
    checkedAt:"2026-12-14"
  },
  {
    id:"rail-passengers",
    title:"Diritti dei passeggeri ferroviari",
    authority:"EUR-Lex",
    legalBasis:"Regolamento (UE) 2021/782, artt. 18 e 19",
    url:"https://eur-lex.europa.eu/eli/reg/2021/782/oj?locale=it",
    topics:["rail-delay","rail-cancel","rail-strike","rail-reroute","rail-connection","rail-refund","rail-accessibility"],
    principle:"Disciplina rimborso o itinerario alternativo quando è prevedibile un ritardo all'arrivo di almeno 60 minuti e la compensazione per ritardo, nei casi previsti.",
    caveat:"Distinguere rimborso del viaggio non effettuato, prosecuzione/riprotezione e compensazione per ritardo; verificare eccezioni, titolo di viaggio e condizioni applicabili.",
    checkedAt:"2026-12-14"
  },
  {
    id:"package-travel",
    title:"Pacchetti turistici e diritti del viaggiatore",
    authority:"EUR-Lex",
    legalBasis:"Direttiva (UE) 2015/2302, in particolare art. 12",
    url:"https://eur-lex.europa.eu/legal-content/IT/TXT/?uri=CELEX:32015L2302",
    topics:["package-holiday","hotel-cancel","travel"],
    principle:"Regola la risoluzione del pacchetto turistico, le spese eventualmente dovute e il rimborso in specifiche ipotesi di annullamento.",
    caveat:"Non confondere un pacchetto turistico con una prenotazione alberghiera o un volo acquistati separatamente. Le modifiche europee con applicazione prevista dal 2028/2029 non vanno applicate come diritto già vigente nel 2026.",
    checkedAt:"2026-12-14"
  },
  {
    id:"payment-services",
    title:"Servizi di pagamento — operazioni non autorizzate o inesatte",
    authority:"Normattiva",
    legalBasis:"D.Lgs. 27 gennaio 2010, n. 11, e successive modifiche",
    url:"https://www.normattiva.it/eli/id/2010/02/13/010G0027/CONSOLIDATED",
    topics:["bank-unauthorized","bank-card","bank-transfer","bank-direct-debit","bank-fees","bank-atm","bank-refund","bank-fraud"],
    principle:"Disciplina la responsabilità dei prestatori di servizi di pagamento, la segnalazione delle operazioni non autorizzate o inesatte e il ripristino del conto nei casi previsti.",
    caveat:"Non ogni truffa o pagamento contestato dà automaticamente diritto al rimborso: contano autorizzazione, autenticazione, condotta delle parti, tempestività e prove.",
    checkedAt:"2026-12-14"
  },
  {
    id:"energy-tiqv",
    title:"Qualità commerciale e indennizzi automatici nei settori energia",
    authority:"ARERA",
    legalBasis:"TIQV — testo vigente dal 1° gennaio 2026 e relativi provvedimenti",
    url:"https://www.arera.it/fileadmin/allegati/docs/16/TIQV_Allegato_A_in_vigore_dal_1_gennaio_2026.pdf",
    topics:["energy-bill","energy-estimate","energy-double","energy-switch","energy-cancel","energy-interruption","energy-refund","energy-price","energy-meter","energy-compensation"],
    principle:"Definisce standard specifici e generali per reclami e prestazioni commerciali, con indennizzi automatici quando ricorrono le condizioni previste.",
    caveat:"Importo, standard, esclusioni e modalità dipendono dalla prestazione e dal testo vigente alla data del disservizio; non applicare una cifra unica a ogni bolletta contestata.",
    checkedAt:"2026-12-14"
  },
  {
    id:"telecom-indemnities",
    title:"Indennizzi e controversie nelle comunicazioni elettroniche",
    authority:"AGCOM",
    legalBasis:"Delibera n. 347/18/CONS e successive modifiche e integrazioni",
    url:"https://www.agcom.it/provvedimenti/delibera-347-18-cons",
    topics:["telecom-billing","telecom-outage","telecom-switch"],
    principle:"Contiene il regolamento sugli indennizzi applicabili nelle controversie tra utenti e operatori di comunicazioni elettroniche.",
    caveat:"La fattispecie concreta, la durata, il contratto, gli indennizzi già riconosciuti e le modifiche successive incidono sul calcolo.",
    checkedAt:"2026-12-14"
  },
  {
    id:"insurance-complaints",
    title:"Reclami assicurativi",
    authority:"IVASS",
    legalBasis:"Procedura reclami e disposizioni di vigilanza IVASS",
    url:"https://www.ivass.it/consumatori/reclami/",
    topics:["insurance-claim","insurance-policy","ins-claim","ins-delay","ins-denial","ins-policy","ins-premium","ins-car","ins-home","ins-health","ins-travel","ins-legal"],
    principle:"Il reclamo va presentato prima all'impresa o all'intermediario competente; IVASS indica il termine di risposta e i passaggi successivi.",
    caveat:"La procedura di reclamo non equivale automaticamente all'accoglimento del sinistro o al diritto al rimborso: servono polizza, garanzie, esclusioni e documenti.",
    checkedAt:"2026-12-14"
  },
  {
    id:"banking-guidance",
    title:"Guida Banca d'Italia alle operazioni di pagamento non autorizzate",
    authority:"Banca d'Italia",
    legalBasis:"D.Lgs. 11/2010 e disciplina europea dei servizi di pagamento",
    url:"https://economiapertutti.bancaditalia.it/notizie-e-rubriche/notizie/operazioni-di-pagamento-non-autorizzate/",
    topics:["bank-unauthorized","bank-card","bank-transfer"],
    principle:"Spiega come disconoscere un'operazione e quali obblighi gravano sul prestatore di servizi di pagamento.",
    caveat:"È una guida istituzionale utile per comprendere la disciplina, ma in caso di conflitto prevalgono la legge vigente e la valutazione documentale del caso.",
    checkedAt:"2026-12-14"
  },
  {
    id:"air-baggage-montreal",
    title:"Bagagli aerei: Convenzione di Montreal e responsabilità del vettore",
    authority:"ENAC",
    legalBasis:"Convenzione di Montreal del 1999; Regolamento (CE) n. 2027/97 come modificato",
    url:"https://www.enac.gov.it/argomento-faq/diritti-dei-passeggeri/",
    topics:["flight-baggage-lost","flight-baggage-damage","flight-baggage-delay"],
    principle:"La disciplina internazionale regola la responsabilità del vettore per distruzione, perdita, danno e ritardo nella riconsegna del bagaglio.",
    caveat:"Perdita, danno e ritardo hanno presupposti e termini di denuncia differenti. Occorre conservare il PIR, le ricevute e le comunicazioni e verificare la versione vigente della Convenzione e i limiti applicabili.",
    checkedAt:"2026-12-14"
  },
  {
    id:"enac-air-claims",
    title:"Come presentare un reclamo per cancellazione, ritardo o negato imbarco",
    authority:"ENAC",
    legalBasis:"Regolamento (CE) n. 261/2004 e normativa nazionale di attuazione",
    url:"https://www.enac.gov.it/passeggeri/diritti-dei-passeggeri/modalita-di-reclamo-per-negato-imbarco-cancellazione-ritardo",
    topics:["flight-delay","flight-cancel","flight-overbook","flight-reroute"],
    principle:"Il reclamo va rivolto in prima battuta alla compagnia aerea che ha emesso il biglietto e, nei viaggi tutto compreso, anche al tour operator secondo il caso.",
    caveat:"La pagina ENAC indica termini e modalità di reclamo; il termine cautelativo suggerito non sostituisce la verifica della prescrizione applicabile al caso concreto.",
    checkedAt:"2026-12-14"
  },
  {
    id:"art-rail-passengers",
    title:"Tutela dei diritti dei passeggeri ferroviari",
    authority:"Autorità di Regolazione dei Trasporti",
    legalBasis:"Regolamento (UE) 2021/782 e D.Lgs. 17 aprile 2014, n. 70",
    url:"https://www.autorita-trasporti.it/tutela-diritti-dei-passeggeri-trasporto-ferroviario/",
    topics:["rail-delay","rail-cancel","rail-strike","rail-connection","rail-refund","rail-accessibility"],
    principle:"ART vigila sui diritti dei passeggeri ferroviari e indica i rimedi per ritardi, coincidenze perse, soppressioni, assistenza e reclami.",
    caveat:"Verificare eventuali esenzioni per servizi specifici, il contratto di trasporto e le procedure applicabili all'impresa ferroviaria.",
    checkedAt:"2026-12-14"
  },
  {
    id:"agcom-conciliaweb",
    title:"ConciliaWeb per controversie telefoniche, Internet e pay TV",
    authority:"AGCOM / MIMIT",
    legalBasis:"Disciplina AGCOM delle procedure di risoluzione delle controversie tra utenti e operatori",
    url:"https://www.mimit.gov.it/it/sceglialternativa/strumenti/conciliaweb-agcom",
    topics:["tel-billing","tel-outage","tel-switch","tel-cancel","tel-refund","tel-contract","tel-price","tel-roaming","tel-device","tel-tv"],
    principle:"La procedura consente di gestire controversie su fatture anomale, addebiti, disservizi, ritardi nei rimborsi, portabilità e recesso.",
    caveat:"Prima di avviare la conciliazione occorre seguire il percorso di reclamo previsto e verificare competenza, documentazione e condizioni di ammissibilità.",
    checkedAt:"2026-12-14"
  },
,
  {
    id:"agcom-postal-indennizzi",
    title:"Reclami e indennizzi per servizi postali e corrieri",
    authority:"AGCOM",
    legalBasis:"Delibere AGCOM 184/13/CONS e 323/23/CONS; disciplina vigente sui servizi postali",
    url:"https://www.agcom.it/competenze/servizi-postali/vigilanza-e-tutela-degli-utenti-nel-settore-postale/controversie-tra-utenti-ed-operatori",
    topics:["postal","courier-lost","courier-damage","courier-delay","courier-delivered","courier-pickup","courier-refund"],
    principle:"Per i disservizi postali, inclusi quelli dei corrieri quando operano come fornitori di servizi postali, occorre prima presentare reclamo all'operatore. Se la risposta non è soddisfacente o manca nei termini, sono previste procedure di conciliazione e successiva definizione della controversia; il regolamento AGCOM prevede specifici indennizzi nei casi applicabili.",
    caveat:"Non esiste un rimborso automatico uguale per ogni pacco perso o in ritardo. Verificare il prodotto acquistato, la Carta dei servizi, le condizioni contrattuali, la prova del contenuto e del valore, la responsabilità e le esclusioni. L'indennizzo AGCOM non coincide con il risarcimento integrale del danno.",
    checkedAt:"2026-12-15"
  }
];

export function getRefundLawReferences(topicId?: string | null) {
  if (!topicId) return REFUND_LAW_LIBRARY.filter(item => item.id === "consumer-code");
  const matches = REFUND_LAW_LIBRARY.filter(item => item.topics.includes(topicId));
  if (matches.some(item => item.id === "consumer-code")) return matches;
  const general = REFUND_LAW_LIBRARY.find(item => item.id === "consumer-code");
  return general ? [...matches, general] : matches;
}
