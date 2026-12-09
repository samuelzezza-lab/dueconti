import type {WatcherDefinition} from "../types";
export const watcherDefinitions:WatcherDefinition[]=[
{key:"agenas",label:"AGENAS — PNLA / PNE",allowedHosts:["portaletrasparenzaservizisanitari.it","agenas.gov.it","pne.agenas.it"],allowedTargets:["tempi_attesa","indicatori","strutture"],envUrl:"RADAR_WATCHER_AGENAS_URL",envSourceId:"RADAR_SOURCE_AGENAS_ID"},
{key:"regioni",label:"Open Data regionali",allowedHosts:["dati.regione.lombardia.it","dati.emilia-romagna.it","dati.veneto.it","dati.piemonte.it","dati.toscana.it"],allowedTargets:["tempi_attesa","tariffe_ssn","diritti","strutture"],envUrl:"RADAR_WATCHER_REGIONI_URL",envSourceId:"RADAR_SOURCE_REGIONI_ID"},
{key:"ministero_salute",label:"Ministero della Salute",allowedHosts:["dati.salute.gov.it","salute.gov.it"],allowedTargets:["prestazioni","strutture","tariffe_ssn","diritti"],envUrl:"RADAR_WATCHER_MINISTERO_URL",envSourceId:"RADAR_SOURCE_MINISTERO_ID"},
{key:"sanita_privata",label:"Listini diretti cliniche e poliambulatori",allowedHosts:["santagostino.it","auxologico.it","humanitas.it","synlab.it","lifebrain.it"],allowedTargets:["prezzi_privati","strutture"],envUrl:"RADAR_WATCHER_SANITA_PRIVATA_URL",envSourceId:"RADAR_SOURCE_SANITA_PRIVATA_ID"},
{key:"alpi",label:"Tariffari ALPI delle Aziende Sanitarie",allowedHosts:[],allowedTargets:["prezzi_privati","strutture"],envUrl:"RADAR_WATCHER_ALPI_URL",envSourceId:"RADAR_SOURCE_ALPI_ID"},
{key:"inps",label:"INPS — Open Data e Rendiconti",allowedHosts:["servizi2.inps.it","inps.it"],allowedTargets:["indicatori"],envUrl:"RADAR_WATCHER_INPS_URL",envSourceId:"RADAR_SOURCE_INPS_ID"},
{key:"istat",label:"ISTAT — servizi prima infanzia",allowedHosts:["esploradati.istat.it","istat.it"],allowedTargets:["indicatori"],envUrl:"RADAR_WATCHER_ISTAT_URL",envSourceId:"RADAR_SOURCE_ISTAT_ID"},
{key:"giustizia",label:"Ministero della Giustizia — DG-Stat",allowedHosts:["datiestatistiche.giustizia.it","giustizia.it"],allowedTargets:["indicatori"],envUrl:"RADAR_WATCHER_GIUSTIZIA_URL",envSourceId:"RADAR_SOURCE_GIUSTIZIA_ID"},
{key:"bancaditalia",label:"Banca d'Italia — costo conti",allowedHosts:["bancaditalia.it"],allowedTargets:["indicatori","conti_bancari"],envUrl:"RADAR_WATCHER_BANCADITALIA_URL",envSourceId:"RADAR_SOURCE_BANCADITALIA_ID"},
{key:"albi_on_demand",label:"CNDCEC — verifica puntuale albo",allowedHosts:["ricerca.commercialisti.it"],allowedTargets:[],envUrl:"",envSourceId:"",onDemandOnly:true}
];
