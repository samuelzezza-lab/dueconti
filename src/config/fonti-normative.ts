import { FONTI_LEGISLATIVE_TERRITORIALI } from "./fonti-legislative-territoriali";
/** Elenco di fonti istituzionali di riferimento. La presenza in questo catalogo non prova un monitoraggio automatico né una verifica legale in tempo reale. */
export const FONTI_NORMATIVE_WATCH = [
{ id:"GU", ente:"Gazzetta Ufficiale", url:"https://www.gazzettaufficiale.it/", ambito:"decreti nazionali, leggi e atti" },
{ id:"MIN_SALUTE_TARIFFE", ente:"Ministero della Salute - Tariffe SSN", url:"https://www.salute.gov.it/new/it/tema/programmazione-e-finanziamento-del-ssn/tariffari-nazionali-delle-prestazioni-del-ssn/", ambito:"nomenclatori, LEA e tariffe" },
{ id:"MIN_SALUTE_ATTESE", ente:"Ministero della Salute - Liste di attesa", url:"https://www.salute.gov.it/new/it/tema/liste-di-attesa/", ambito:"PNGLA e percorsi di tutela" },
{ id:"AGENAS", ente:"AGENAS - Liste di attesa", url:"https://www.agenas.gov.it/", ambito:"bollettini e indicatori PNLA" },
{ id:"PNLA", ente:"Portale Trasparenza Servizi Sanitari", url:"https://portaletrasparenzaservizisanitari.it/", ambito:"flussi e indicatori nazionali" },
{ id:"NORMATTIVA_CONSUMO", ente:"Normattiva — Codice del consumo", url:"https://www.normattiva.it/eli/id/2005/10/08/005G0232/CONSOLIDATED", ambito:"recesso, garanzia legale, contratti e tutela consumatori" },
{ id:"NORMATTIVA_RIPARAZIONE_2026", ente:"Normattiva — D.Lgs. 176/2026", url:"https://www.normattiva.it/eli/id/2026/10/07/26G00191/ORIGINAL", ambito:"diritto alla riparazione e modifiche al Codice del consumo" },
{ id:"PNGLA_2026_2028", ente:"Ministero della Salute — PNGLA 2026–2028", url:"https://www.salute.gov.it/new/it/tema/liste-di-attesa/piano-nazionale-governo-liste-di-attesa/", ambito:"classi di priorità, CUP, tempi massimi e percorsi di tutela" },
{ id:"ARERA_TIQV_2026", ente:"ARERA — TIQV 2026", url:"https://www.arera.it/fileadmin/allegati/docs/16/TIQV_Allegato_A_in_vigore_dal_1_gennaio_2026.pdf", ambito:"reclami energia, rettifiche e indennizzi automatici" },
{ id:"ARERA_399_2025", ente:"ARERA — Delibera 399/2025/R/com", url:"https://www.arera.it/atti-e-provvedimenti/dettaglio/25/399-25", ambito:"aggiornamento qualità servizi vendita luce e gas dal 2026" },
{ id:"ARERA_TIQV_2027", ente:"ARERA — Delibera 213/2026/R/com", url:"https://www.arera.it/atti-e-provvedimenti/dettaglio/26/213-26", ambito:"nuovo TIQV approvato nel 2026, efficace dal 1 gennaio 2027" },
{ id:"IVASS_AAS_2026", ente:"IVASS — Arbitro Assicurativo", url:"https://www.ivass.it/consumatori/aas/index.html", ambito:"reclami e ricorsi assicurativi dal 15 gennaio 2026" },
{ id:"AGCOM_POSTALE", ente:"AGCOM — controversie servizi postali", url:"https://www.agcom.it/competenze/servizi-postali/vigilanza-e-tutela-degli-utenti-nel-settore-postale/controversie-tra-utenti-ed-operatori", ambito:"reclami, conciliazione e indennizzi postali" },
{ id:"PSD2_NORMATTIVA", ente:"Normattiva — servizi di pagamento", url:"https://www.normattiva.it/eli/id/2010/02/13/010G0027/CONSOLIDATED", ambito:"operazioni di pagamento non autorizzate o inesatte" },
{ id:"VETERINARI_MEDICINALI", ente:"Normattiva — D.Lgs. 218/2023", url:"https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2023-12-07;218", ambito:"medicinali veterinari, prescrizione e dispensazione" },
{ id:"IMPIANTI_DM37", ente:"Gazzetta Ufficiale — D.M. 37/2008", url:"https://www.gazzettaufficiale.it/eli/id/2008/03/12/008G0060/sg", ambito:"imprese installatrici e conformità impianti negli edifici" }
] as const;
export const FONTI_WATCH_COMPLETE = [...FONTI_NORMATIVE_WATCH, ...FONTI_LEGISLATIVE_TERRITORIALI] as const;
export const INTERVALLO_WATCHDOG_MINUTI = 720;
