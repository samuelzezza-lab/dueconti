export type ServiceAppointmentCategory = { id: string; label: string; aliases: string[]; group: "general" | "health" | "public" | "commercial" | "professional" | "education" };

export const SERVICE_APPOINTMENT_CATEGORIES: ServiceAppointmentCategory[] = [
  { id: "post-office", label: "ufficio postale", aliases: ["poste","poste italiane","ufficio postale"], group: "general" },
  { id: "bank", label: "banca", aliases: ["banca","filiale bancaria","istituto bancario","intesa sanpaolo","unicredit","banco bpm","bper","monte dei paschi","mps","banca sella","fineco","revolut","ing","bnl","credit agricole","mediobanca"], group: "general" },
  { id: "veterinary", label: "veterinario", aliases: ["veterinario","veterinaria","clinica veterinaria","ambulatorio veterinario"], group: "general" },
  { id: "doctor", label: "medico", aliases: ["medico","studio medico","ambulatorio","visita medica","medico di base","dermatologo","dermatologa","dermatologica","neurologo","neurologica","oncologo","oncologica","radiologo","radiologica","urologo","urologica","endocrinologo","endocrinologica","gastroenterologo","gastroenterologica","reumatologo","reumatologica","ematologo","ematologica","allergologo","allergologica","otorino","otorinolaringoiatra","psichiatra","medico specialista","specialista"], group: "health" },
  { id: "dentist", label: "dentista", aliases: ["dentista","studio dentistico","odontoiatra","visita odontoiatrica"], group: "health" },
  { id: "pharmacy", label: "farmacia", aliases: ["farmacia","farmacista"], group: "general" },
  { id: "municipality", label: "comune", aliases: ["comune","municipio","ufficio comunale"], group: "public" },
  { id: "registry-office", label: "anagrafe", aliases: ["anagrafe","ufficio anagrafe","stato civile"], group: "public" },
  { id: "tax-office", label: "agenzia delle entrate", aliases: ["agenzia delle entrate","ufficio delle entrate","ufficio fiscale"], group: "public" },
  { id: "social-security", label: "inps", aliases: ["inps","ufficio inps","patronato"], group: "public" },
  { id: "police", label: "polizia", aliases: ["questura","commissariato","polizia","carabinieri"], group: "public" },
  { id: "car-workshop", label: "officina", aliases: ["officina","meccanico","autofficina","centro assistenza auto"], group: "commercial" },
  { id: "tyre-shop", label: "gommista", aliases: ["gommista","centro pneumatici","officina gomme"], group: "commercial" },
  { id: "driving-school", label: "autoscuola", aliases: ["autoscuola","scuola guida"], group: "commercial" },
  { id: "lawyer", label: "avvocato", aliases: ["avvocato","studio legale","consulenza legale"], group: "professional" },
  { id: "accountant", label: "commercialista", aliases: ["commercialista","studio commercialista","consulente fiscale"], group: "professional" },
  { id: "notary", label: "notaio", aliases: ["notaio","studio notarile"], group: "professional" },
  { id: "insurance", label: "assicurazione", aliases: ["assicurazione","agenzia assicurativa","compagnia assicurativa"], group: "commercial" },
  { id: "telecom-store", label: "negozio telefonia", aliases: ["negozio telefonia","negozio telefoni","centro tim","negozio vodafone","negozio windtre"], group: "commercial" },
  { id: "energy-office", label: "fornitore energia", aliases: ["fornitore energia","fornitore luce","fornitore gas","azienda energia","sportello energia"], group: "commercial" },
  { id: "university", label: "universita", aliases: ["universita","segreteria universitaria","ateneo","segreteria studenti"], group: "education" },
  { id: "school", label: "scuola", aliases: ["scuola","segreteria scolastica","istituto scolastico"], group: "education" },
  { id: "childcare", label: "asilo nido", aliases: ["asilo nido","scuola materna","scuola dell infanzia"], group: "education" },
  { id: "beauty-salon", label: "centro estetico", aliases: ["centro estetico","estetista","istituto di bellezza"], group: "commercial" },
  { id: "hairdresser", label: "parrucchiere", aliases: ["parrucchiere","barbiere","salone parrucchieri"], group: "commercial" },
  { id: "optician", label: "ottico", aliases: ["ottico","negozio occhiali","centro ottico"], group: "commercial" },
  { id: "physiotherapy", label: "fisioterapista", aliases: ["fisioterapista","centro fisioterapia","fisioterapia"], group: "health" },
  { id: "psychologist", label: "psicologo", aliases: ["psicologo","psicoterapeuta","studio psicologico"], group: "health" },
  { id: "pet-grooming", label: "toelettatura", aliases: ["toelettatura","toelettatore","toelettatura cani","toelettatura animali"], group: "commercial" },
  { id: "animal-shelter", label: "canile", aliases: ["canile","gattile","rifugio animali","associazione protezione animali"], group: "general" },
  { id: "real-estate", label: "agenzia immobiliare", aliases: ["agenzia immobiliare","agente immobiliare","immobiliare"], group: "commercial" },
  { id: "travel-agency", label: "agenzia viaggi", aliases: ["agenzia viaggi","tour operator","agenzia turistica"], group: "commercial" },
  { id: "repair-shop", label: "centro riparazioni", aliases: ["centro riparazioni","riparazione elettrodomestici","assistenza tecnica","centro assistenza"], group: "commercial" },
  { id: "sports-center", label: "centro sportivo", aliases: ["centro sportivo","palestra","piscina","campo sportivo"], group: "commercial" },
  { id: "public-health-office", label: "asl", aliases: ["asl","azienda sanitaria","distretto sanitario","consultorio"], group: "health" },
  { id: "caf", label: "centro CAF", aliases: ["caf","centro assistenza fiscale","centro fiscale"], group: "professional" },
  { id: "employment-office", label: "centro per l'impiego", aliases: ["centro per l impiego","ufficio di collocamento","centro impiego"], group: "public" },
  { id: "motorization", label: "motorizzazione", aliases: ["motorizzazione","ufficio motorizzazione civile"], group: "public" },
  { id: "aci", label: "ACI", aliases: ["aci","automobile club","ufficio pratiche auto"], group: "commercial" },
  { id: "consulate", label: "consolato", aliases: ["consolato","ambasciata","ufficio consolare"], group: "public" },
  { id: "court", label: "tribunale", aliases: ["tribunale","cancelleria tribunale","ufficio giudiziario"], group: "public" },
  { id: "passport-office", label: "ufficio passaporti", aliases: ["ufficio passaporti","passaporto in questura","rilascio passaporto"], group: "public" },
  { id: "lab-tests", label: "laboratorio analisi", aliases: ["laboratorio analisi","centro prelievi","analisi del sangue"], group: "health" },
  { id: "radiology", label: "centro radiologico", aliases: ["centro radiologico","radiologia","centro diagnostico"], group: "health" },
  { id: "pediatrician", label: "pediatra", aliases: ["pediatra","studio pediatrico","visita pediatrica","pediatrica"], group: "health" },
  { id: "cardiologist", label: "cardiologo", aliases: ["cardiologo","studio cardiologico","visita cardiologica","cardiologica"], group: "health" },
  { id: "gynecologist", label: "ginecologo", aliases: ["ginecologo","studio ginecologico","visita ginecologica","ginecologica"], group: "health" },
  { id: "orthopedist", label: "ortopedico", aliases: ["ortopedico","studio ortopedico","visita ortopedica","ortopedica"], group: "health" },
  { id: "podiatrist", label: "podologo", aliases: ["podologo","podologia","podiatra","podiatrica","visita al piede","studio podologico"], group: "health" },
  { id: "speech-therapist", label: "logopedista", aliases: ["logopedista","centro logopedia"], group: "health" },
  { id: "dietitian", label: "nutrizionista", aliases: ["nutrizionista","dietologo","dietista"], group: "health" },
  { id: "ophthalmologist", label: "oculista", aliases: ["oculista","studio oculistico","centro oculistico","visita oculistica","oculistica"], group: "health" },
  { id: "plumber", label: "idraulico", aliases: ["idraulico","idraulica","pronto intervento idraulico","impianto idraulico"], group: "commercial" },
  { id: "electrician", label: "elettricista", aliases: ["elettricista","impianto elettrico","elettricista civile"], group: "commercial" },
  { id: "boiler-technician", label: "tecnico caldaie", aliases: ["caldaista","tecnico caldaia","manutenzione caldaia","assistenza caldaia"], group: "commercial" },
  { id: "air-conditioning-technician", label: "tecnico climatizzazione", aliases: ["tecnico climatizzazione","assistenza condizionatori","installatore climatizzatori","manutenzione climatizzatore"], group: "commercial" },
  { id: "locksmith", label: "fabbro", aliases: ["fabbro","serratura","pronto intervento serrature","riparazione serratura"], group: "commercial" },
  { id: "building-contractor", label: "impresa edile", aliases: ["impresa edile","ditta ristrutturazioni","muratore","ristrutturazione casa"], group: "commercial" },
  { id: "window-installer", label: "serramentista", aliases: ["serramentista","installazione infissi","riparazione finestre","installazione serramenti"], group: "commercial" },
  { id: "auto-body-shop", label: "carrozzeria", aliases: ["carrozzeria","carrozziere","riparazione carrozzeria","verniciatura auto"], group: "commercial" },
  { id: "auto-electrician", label: "elettrauto", aliases: ["elettrauto","officina elettrauto","impianto elettrico auto"], group: "commercial" },
  { id: "car-inspection", label: "centro revisioni auto", aliases: ["centro revisioni","revisione auto","revisione automobile"], group: "commercial" },
  { id: "employment-agency", label: "agenzia per il lavoro", aliases: ["agenzia per il lavoro","agenzia interinale"], group: "commercial" },
];

const ACTION_TERMS = ["appuntament", "prenot", "visita", "fissare", "fissarmi", "prendere un turno", "turno", "sportello", "consulenza", "controllo", "ricevimento", "mettermi in fila", "andare da", "devo andare", "spostare un appuntamento", "disponibilita"];
const EXAMPLE_TEMPLATES = ["Voglio prenotare un appuntamento presso {service} a {city}","Come posso fissare una visita da {service} a {city}?","Mi serve un appuntamento allo sportello di {service} a {city}","Vorrei prendere un turno da {service} a {city}","Devo andare da {service}, come prenoto?","C'e disponibilita per un appuntamento con {service} a {city}?","Mi aiuti a trovare il sito ufficiale per prenotare da {service}?","Vorrei spostare un appuntamento presso {service} a {city}","Devo fissare un controllo con {service} a {city}","Cerco una sede di {service} che riceva su appuntamento a {city}","Come prenoto una consulenza presso {service} a {city}?","Vorrei sapere come prendere un appuntamento online da {service}","Mi occorre prenotare {service} nella zona di {city}.","Puoi indicarmi come prendere appuntamento per {service} a {city}?","Devo presentarmi da {service} a {city}: serve prenotare?","Vorrei sapere quali documenti servono per prenotare {service} a {city}.","Come faccio a cambiare giorno per l'appuntamento da {service} a {city}?","Mi cerchi la sede ufficiale di {service} a {city} che riceve su appuntamento?","Devo parlare con {service} a {city}, come posso fissare un incontro?","Vorrei prenotare un servizio presso {service} vicino a {city}.","Qual è la procedura corretta per un appuntamento con {service} a {city}?","Mi aiuti a capire dove devo andare per prenotare {service} a {city}?","Ho bisogno di un appuntamento allo sportello {service} nella città di {city}.","È possibile prenotare online {service} a {city}?","Come annullo un appuntamento già fissato da {service} a {city}?","Vorrei controllare le modalità di accesso per prenotare {service} a {city}."];

function normalize(value: string) {
  return " " + value.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim() + " ";
}

export function matchServiceAppointment(message: string) {
  const normalized = normalize(message);
  if (!ACTION_TERMS.some(term => normalized.includes(normalize(term).trim()))) return null;
  let best: { category: ServiceAppointmentCategory; score: number } | null = null;
  for (const category of SERVICE_APPOINTMENT_CATEGORIES) for (const alias of [category.label, ...category.aliases]) {
    const candidate = normalize(alias);
    if (!normalized.includes(candidate)) continue;
    const score = candidate.trim().split(/\\s+/).length * 10 + candidate.length;
    if (!best || score > best.score) best = { category, score };
  }
  return best?.category ?? null;
}

export const SERVICE_APPOINTMENT_EXAMPLES = SERVICE_APPOINTMENT_CATEGORIES.flatMap(category => EXAMPLE_TEMPLATES.map((template, index) => ({ id: category.id + "-" + String(index + 1).padStart(2, "0"), categoryId: category.id, text: template.replaceAll("{service}", category.label).replaceAll("{city}", "Torino") })));
