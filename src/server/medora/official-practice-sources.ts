/**
 * Institutional navigation index for Sanità360 practice checks.
 *
 * These records are source pointers, not a legal rule engine. The application
 * does not fetch or validate the linked documents at request time. Never use
 * this catalogue alone to certify compliance, deadlines, eligibility or FSE
 * submission readiness.
 */
export type OfficialPracticeSource = {
  id: string;
  title: string;
  issuer: string;
  scope: "national";
  url: string;
  publishedAt?: string;
  checkedAt: "2026-12-17";
  useFor: string;
  limitations: string;
};

export const officialPracticeSources: readonly OfficialPracticeSource[] = [
  {
    id: "fse-ministerial-overview-2026",
    title: "Il Fascicolo Sanitario Elettronico: come funziona, a cosa serve e quali vantaggi offre",
    issuer: "Ministero della Salute",
    scope: "national",
    url: "https://www.salute.gov.it/new/it/prodotti-editoriali/il-fascicolo-sanitario-elettronico-come-funziona-cosa-serve-e-quali-vantaggi/",
    publishedAt: "2026-05-07",
    checkedAt: "2026-12-17",
    useFor: "Panoramica istituzionale aggiornata sul FSE 2.0 e sui documenti e servizi descritti per i cittadini.",
    limitations: "Materiale informativo: non sostituisce decreti, specifiche tecniche, regole regionali o procedure del singolo ente.",
  },
  {
    id: "fse-ministry-norms",
    title: "FSE – Norme e atti",
    issuer: "Ministero della Salute",
    scope: "national",
    url: "https://www.pnrr.salute.gov.it/it/pnrr-contenuti-di-sezione/norme-e-atti/",
    checkedAt: "2026-12-17",
    useFor: "Reperire gli atti normativi ufficiali, inclusi gli aggiornamenti al decreto FSE 2.0.",
    limitations: "Occorre aprire e verificare il testo vigente dell'atto applicabile al soggetto, al documento e al contesto.",
  },
  {
    id: "agid-health-digital",
    title: "Sanità digitale – documentazione e specifiche tecniche",
    issuer: "Agenzia per l'Italia Digitale (AgID)",
    scope: "national",
    url: "https://www.agid.gov.it/it/piattaforme/sanita-digitale",
    checkedAt: "2026-12-17",
    useFor: "Individuare framework, dataset e specifiche tecniche di interoperabilità FSE pubblicate da AgID.",
    limitations: "La pagina elenca documenti tecnici: va verificata la versione applicabile e l'eventuale documentazione successiva del Ministero e della Regione.",
  },
  {
    id: "fse-ministry-technical-guide-v2",
    title: "Fascicolo Sanitario Elettronico – Versione 2.0",
    issuer: "Ministero della Salute",
    scope: "national",
    url: "https://www.salute.gov.it/imgs/C_17_pagineAree_5496_3_file.pdf",
    checkedAt: "2026-12-17",
    useFor: "Consultare la guida tecnica FSE 2.0, inclusi classificazione documentale e aspetti di interoperabilità.",
    limitations: "Verificare sempre eventuali revisioni, allegati e specifiche regionali più recenti prima di applicare indicazioni operative.",
  },
] as const;

export function getOfficialPracticeSources(task: string): readonly OfficialPracticeSource[] {
  return task === "practice_fse_readiness" ? officialPracticeSources : [];
}

export function formatOfficialPracticeSources(task: string): string {
  const sources = getOfficialPracticeSources(task);
  if (sources.length === 0) return "";

  return [
    "INDICE DI FONTI ISTITUZIONALI (solo collegamenti di consultazione; non sono stati scaricati né verificati i testi integrali in questa richiesta):",
    ...sources.map((source) =>
      `- ${source.issuer}: ${source.title} | URL: ${source.url} | controllo del collegamento: ${source.checkedAt} | uso: ${source.useFor} | limite: ${source.limitations}`,
    ),
    "Non trattare questo indice come prova che una regola sia vigente o applicabile. Non dedurre da questi soli titoli requisiti, scadenze, obblighi o conformità. Chiedi all'operatore di aprire la fonte e allegare il testo ufficiale applicabile.",
  ].join("\n");
}
