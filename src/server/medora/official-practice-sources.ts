/**
 * Versioned institutional source catalogue for Sanità360 practice checks.
 *
 * Important: this is a curated navigation catalogue, NOT an automatic legal
 * feed or a legal-rule engine. No page/PDF is downloaded at request time.
 * "checkedAt" records a human catalogue review, not verification that a
 * particular provision applies to a provider, document, region or date.
 */
export type OfficialPracticeSource = {
  id: string;
  title: string;
  issuer: string;
  scope: "national";
  documentType: "normative_act" | "institutional_index" | "technical_reference";
  officialIdentifier?: string;
  publishedAt?: string;
  effectiveFrom?: string;
  amends?: readonly string[];
  url: string;
  checkedAt: "2026-12-17";
  useFor: string;
  limitations: string;
};

export const officialPracticeSources: readonly OfficialPracticeSource[] = [
  {
    id: "fse-decree-2025-11-11",
    title: "Decreto 11 novembre 2025 – Modifiche al decreto 7 settembre 2023, concernente il FSE 2.0",
    issuer: "Ministero della Salute",
    scope: "national",
    documentType: "normative_act",
    officialIdentifier: "25A06570 – GU Serie Generale n. 286 del 10-12-2025",
    publishedAt: "2025-12-10",
    effectiveFrom: "2025-12-10",
    amends: ["fse-decree-2023-09-07", "fse-amendment-2024-12-30"],
    url: "https://www.gazzettaufficiale.it/atto/vediMenuHTML?atto.codiceRedazionale=25A06570&atto.dataPubblicazioneGazzetta=2025-12-10&tipoSerie=serie_generale&tipoVigenza=originario",
    checkedAt: "2026-12-17",
    useFor: "Individuare l'aggiornamento normativo del 2025 e il relativo Allegato D.",
    limitations: "Va letto insieme al decreto originario e agli atti successivi; non determina da solo l'applicabilità a uno specifico documento o operatore.",
  },
  {
    id: "fse-amendment-2024-12-30",
    title: "Decreto 30 dicembre 2024 – Modifiche al decreto 7 settembre 2023 in materia di FSE 2.0",
    issuer: "Ministero della Salute",
    scope: "national",
    documentType: "normative_act",
    officialIdentifier: "25A00808 – GU Serie Generale n. 33 del 10-02-2025",
    publishedAt: "2025-02-10",
    effectiveFrom: "2025-02-25",
    amends: ["fse-decree-2023-09-07"],
    url: "https://www.gazzettaufficiale.it/atto/vediMenuHTML?atto.codiceRedazionale=25A00808&atto.dataPubblicazioneGazzetta=2025-02-10&tipoSerie=serie_generale&tipoVigenza=originario",
    checkedAt: "2026-12-17",
    useFor: "Individuare le modifiche 2024 al decreto FSE 2.0 e l'Allegato D.",
    limitations: "Non leggere isolatamente: verificare il testo originario, le modifiche 2025 e le versioni degli allegati tecnici.",
  },
  {
    id: "fse-decree-2023-09-07",
    title: "Decreto 7 settembre 2023 – Fascicolo sanitario elettronico 2.0",
    issuer: "Ministero della Salute",
    scope: "national",
    documentType: "normative_act",
    officialIdentifier: "23A05829 – GU Serie Generale n. 249 del 24-10-2023",
    publishedAt: "2023-10-24",
    effectiveFrom: "2023-10-24",
    url: "https://www.gazzettaufficiale.it/atto/vediMenuHTML?atto.codiceRedazionale=23A05829&atto.dataPubblicazioneGazzetta=2023-10-24&tipoSerie=serie_generale&tipoVigenza=originario",
    checkedAt: "2026-12-17",
    useFor: "Testo originario del decreto FSE 2.0 e allegati.",
    limitations: "Testo originario: deve essere letto nel testo coordinato con le modifiche successive.",
  },
  {
    id: "fse-ministry-norms",
    title: "FSE – Norme e atti",
    issuer: "Ministero della Salute",
    scope: "national",
    documentType: "institutional_index",
    url: "https://www.pnrr.salute.gov.it/it/pnrr-contenuti-di-sezione/norme-e-atti/",
    checkedAt: "2026-12-17",
    useFor: "Indice istituzionale per individuare decreti, aggiornamenti e atti collegati al FSE.",
    limitations: "Indice di navigazione: aprire e verificare sempre il singolo atto e i suoi allegati.",
  },
  {
    id: "agid-health-digital",
    title: "Sanità digitale – documentazione e specifiche tecniche",
    issuer: "Agenzia per l'Italia Digitale (AgID)",
    scope: "national",
    documentType: "technical_reference",
    url: "https://www.agid.gov.it/it/piattaforme/sanita-digitale",
    checkedAt: "2026-12-17",
    useFor: "Individuare riferimenti tecnici e specifiche di interoperabilità FSE pubblicati da AgID.",
    limitations: "La pagina può elencare documenti con versioni differenti: controllare data, versione e applicabilità delle singole specifiche.",
  },
  {
    id: "fse-ministry-overview-2026",
    title: "Fascicolo Sanitario Elettronico – pagina informativa istituzionale",
    issuer: "Ministero della Salute",
    scope: "national",
    documentType: "institutional_index",
    publishedAt: "2026-03-20",
    url: "https://www.salute.gov.it/new/it/social-network/fascicolo-sanitario-elettronico-con-te-la-tua-salute/",
    checkedAt: "2026-12-17",
    useFor: "Contesto informativo generale sul FSE per operatori e cittadini.",
    limitations: "Non è una specifica tecnica né un testo normativo.",
  },
] as const;

export function getOfficialPracticeSources(task: string): readonly OfficialPracticeSource[] {
  return task === "practice_fse_readiness" ? officialPracticeSources : [];
}

export function formatOfficialPracticeSources(task: string): string {
  const sources = getOfficialPracticeSources(task);
  if (sources.length === 0) return "";

  return [
    "CATALOGO CURATO DI FONTI ISTITUZIONALI (non è un feed automatico; i testi integrali non vengono scaricati né verificati in tempo reale):",
    ...sources.map((source) =>
      `- [${source.documentType}] ${source.issuer}: ${source.title} | identificativo: ${source.officialIdentifier ?? "non applicabile"} | pubblicazione: ${source.publishedAt ?? "non indicata"} | decorrenza catalogata: ${source.effectiveFrom ?? "da verificare sul testo"} | URL: ${source.url} | revisione catalogo: ${source.checkedAt} | uso: ${source.useFor} | limite: ${source.limitations}`,
    ),
    "ATTENZIONE: la data di revisione del catalogo non certifica vigenza né applicabilità. Non ricostruire il testo coordinato per supposizione. Non dedurre requisiti, scadenze, obblighi o conformità dai metadati. Chiedi all'operatore di allegare il testo ufficiale vigente e gli eventuali allegati/regole regionali pertinenti.",
  ].join("\n");
}
