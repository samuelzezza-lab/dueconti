import { FONTI_LEGISLATIVE_TERRITORIALI } from "./fonti-legislative-territoriali";
/** Fonti istituzionali controllate dal workflow schedulato. Feed HTML: ogni variazione passa da revisione umana. */
export const FONTI_NORMATIVE_WATCH = [
{ id:"GU", ente:"Gazzetta Ufficiale", url:"https://www.gazzettaufficiale.it/", ambito:"decreti nazionali, leggi e atti" },
{ id:"MIN_SALUTE_TARIFFE", ente:"Ministero della Salute - Tariffe SSN", url:"https://www.salute.gov.it/new/it/tema/programmazione-e-finanziamento-del-ssn/tariffari-nazionali-delle-prestazioni-del-ssn/", ambito:"nomenclatori, LEA e tariffe" },
{ id:"MIN_SALUTE_ATTESE", ente:"Ministero della Salute - Liste di attesa", url:"https://www.salute.gov.it/new/it/tema/liste-di-attesa/", ambito:"PNGLA e percorsi di tutela" },
{ id:"AGENAS", ente:"AGENAS - Liste di attesa", url:"https://www.agenas.gov.it/", ambito:"bollettini e indicatori PNLA" },
{ id:"PNLA", ente:"Portale Trasparenza Servizi Sanitari", url:"https://portaletrasparenzaservizisanitari.it/", ambito:"flussi e indicatori nazionali" }
] as const;
export const FONTI_WATCH_COMPLETE = [...FONTI_NORMATIVE_WATCH, ...FONTI_LEGISLATIVE_TERRITORIALI] as const;
export const INTERVALLO_WATCHDOG_MINUTI = 720;
