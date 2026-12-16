import { describe, expect, it } from "vitest";
import { ASSIST_ALL_TOPICS, ASSIST_TRAINING_EXAMPLES, ASSIST_TOPICS, matchAssistTopic } from "../src/lib/assist-intents";
import { COMPANY_ISSUE_TOPICS, COMPANY_TOPIC_COUNT, PROVIDER_DIRECTORY } from "../src/lib/company-intents";
import { classify } from "../src/lib/assist-rules";
import { SERVICE_APPOINTMENT_CATEGORIES, SERVICE_APPOINTMENT_EXAMPLES, matchServiceAppointment } from "../src/lib/service-appointment-intents";
import { getRefundLawReferences } from "../src/lib/refund-law-library";
import { getServicePreparation } from "../src/lib/service-preparation";
import { getServiceKnowledge } from "../src/lib/service-knowledge";
import { getServiceActionPlan } from "../src/lib/service-action-plans";
import { guides, getGuideSources } from "../src/lib/guides";

describe("Knowledge, procedures and guided actions", () => {
  it("maps the six core categories to relevant legal and official sources", () => {
    const cases = [
      ["ricetta e lista d'attesa SSN", "sanita", "pngla-2026"],
      ["preventivo dentista", "dentisti", "informed-consent"],
      ["visita veterinaria e farmaci", "veterinari", "vet-medicines"],
      ["officina auto e riparazione", "auto", "repair-right-2026"],
      ["lavori idraulici in casa", "casa", "civil-appalto"],
      ["reclamo bolletta luce", "energia", "arera-tiqv-2026"]
    ] as const;
    expect(getServiceKnowledge("prenotare un idraulico a Torino", null, "plumber").sector).toBe("casa");
    expect(getServiceKnowledge("appuntamento con elettrauto", null, "auto-electrician").sector).toBe("auto");
    for (const [query, sector, source] of cases) {
      const knowledge = getServiceKnowledge(query);
      expect(knowledge.sector, query).toBe(sector);
      expect(knowledge.sources.some(item => item.id === source), query).toBe(true);
      expect(knowledge.workflow.length, query).toBeGreaterThanOrEqual(3);
      expect(knowledge.directories.length, query).toBeGreaterThan(0);
    }
  });

  it("creates consent-gated plans and never advertises automatic submission", () => {
    const booking = getServiceActionPlan("prenotare un veterinario a Torino", null, "veterinary");
    expect(booking.requiresUserConfirmation).toBe(true);
    expect(booking.allowedActions.join(" ")).toMatch(/dopo un tuo clic/);
    expect(booking.blockedActions.join(" ")).toMatch(/confermare prenotazioni/);
    const complaint = getServiceActionPlan("contestare una bolletta luce", "energy-bill");
    expect(complaint.draft).toContain("Oggetto:");
    expect(complaint.steps.join(" ")).toMatch(/protocollo/i);
  });
});

describe("Editorial guide quality", () => {
  it("publishes a curated set of eight in-depth guides with source links", () => {
    expect(guides).toHaveLength(8);
    for (const guide of guides) {
      const wordCount = guide.sections.flatMap(section => section.paragraphs).join(" ").split(/\s+/).length;
      expect(wordCount, guide.slug).toBeGreaterThanOrEqual(500);
      expect(guide.sections.length, guide.slug).toBeGreaterThanOrEqual(5);
      expect(getGuideSources(guide).length, guide.slug).toBeGreaterThanOrEqual(2);
      expect(guide.updatedAt).toBe("2026-12-15");
    }
  });
});

describe("Portale Italia intent catalog", () => {
  it("contains at least 500 distinct recognizable issue/provider topics", () => {
    expect(COMPANY_TOPIC_COUNT).toBeGreaterThanOrEqual(500);
    expect(ASSIST_ALL_TOPICS.length).toBeGreaterThanOrEqual(500);
    expect(new Set(COMPANY_ISSUE_TOPICS.map(item => item.id)).size).toBe(COMPANY_ISSUE_TOPICS.length);
    expect(PROVIDER_DIRECTORY.length).toBeGreaterThanOrEqual(70);
  });

  it("contains at least 1,000 distinct natural-language examples", () => {
    const unique = new Set(ASSIST_TRAINING_EXAMPLES.map(item => item.text));
    expect(ASSIST_TRAINING_EXAMPLES.length).toBeGreaterThanOrEqual(3_000);
    expect(unique.size).toBe(ASSIST_TRAINING_EXAMPLES.length);
  });


  it("attaches the AGCOM postal dispute framework to courier and parcel topics", () => {
    for (const topic of ["postal", "courier-lost", "courier-damage", "courier-delay", "courier-delivered", "courier-pickup", "courier-refund"]) {
      expect(getRefundLawReferences(topic).some(item => item.id === "agcom-postal-indennizzi"), topic).toBe(true);
    }
    expect(getRefundLawReferences("public-transport").some(item => item.id === "telecom-indemnities")).toBe(false);
  });

  it("recognizes more than 300 appointment examples across public and private services", () => {
    expect(SERVICE_APPOINTMENT_CATEGORIES.length).toBeGreaterThanOrEqual(50);
    expect(SERVICE_APPOINTMENT_EXAMPLES.length).toBeGreaterThanOrEqual(1_000);
    expect(new Set(SERVICE_APPOINTMENT_EXAMPLES.map(item => item.text)).size).toBe(SERVICE_APPOINTMENT_EXAMPLES.length);
    for (const example of SERVICE_APPOINTMENT_EXAMPLES) {
      expect(matchServiceAppointment(example.text)?.id, example.text).toBe(example.categoryId);
      expect(classify(example.text), example.text).toBe("appointment");
    }
  });

  it("provides category-aware preparation checklists without inventing universal requirements", () => {
    const poste=getServicePreparation("post-office","general","Poste Italiane");
    expect(poste.items.some(x=>/conferma|codice/i.test(x))).toBe(true);
    expect(poste.caution).toMatch(/PIN|OTP/i);
    const vet=getServicePreparation("veterinary","general","veterinario");
    expect(vet.items.some(x=>/libretto sanitario/i.test(x))).toBe(true);
    expect(vet.caution).toMatch(/digiunare|digiuno/i);
    const lab=getServicePreparation("lab-tests","health","laboratorio analisi");
    expect(lab.before.join(" ")).toMatch(/digiuno/i);
    expect(lab.caution).toMatch(/farmaci/i);
    for(const category of SERVICE_APPOINTMENT_CATEGORIES){
      const checklist=getServicePreparation(category.id,category.group,category.label);
      expect(checklist.items.length,category.id).toBeGreaterThan(0);
      expect(checklist.before.length,category.id).toBeGreaterThan(0);
    }
  });

  it("routes Poste, banks and veterinarians to the right appointment category, not the CUP", () => {
    expect(matchServiceAppointment("visita alle poste a Torino")?.id).toBe("post-office");
    expect(matchServiceAppointment("appuntamento in banca Intesa a Torino")?.id).toBe("bank");
    expect(matchServiceAppointment("devo prenotare una visita dal veterinario a Torino")?.id).toBe("veterinary");
    expect(matchServiceAppointment("rimborso per pacco perso spedito con Poste Italiane")).toBeNull();
    expect(matchServiceAppointment("visita dermatologica a Torino")?.group).toBe("health");
    expect(classify("visita alle poste a Torino")).toBe("appointment");
    expect(classify("appuntamento in banca a Torino")).toBe("appointment");
    expect(classify("prenotare un appuntamento all’Agenzia delle Entrate a Torino")).toBe("appointment");
    expect(classify("appuntamento con Intesa Sanpaolo per contestare un addebito non autorizzato")).toBe("refund");
    expect(classify("prenotare veterinario a Torino")).toBe("appointment");
    expect(classify("chiedo il rimborso per una visita veterinaria già pagata")).toBe("refund");
  });

  it("maps each generic topic to its expected high-level intent", () => {
    const checked = new Set<string>();
    for (const example of ASSIST_TRAINING_EXAMPLES) {
      if (example.topicId.includes(":") || checked.has(example.topicId)) continue;
      checked.add(example.topicId);
      expect(classify(example.text), example.text).toBe(example.kind);
    }
    // Tutti gli esempi azienda-specifici appartengono al flusso rimborsi.
    for (const example of ASSIST_TRAINING_EXAMPLES.filter(item => item.topicId.includes(":"))) {
      expect(example.kind, example.topicId).toBe("refund");
    }
    expect(checked.size).toBeGreaterThanOrEqual(40);
  });

  it("recognizes concrete refund topics and colloquial aliases", () => {
    expect(matchAssistTopic("Mi hanno perso la valigia durante il volo")?.id).toBe("flight-baggage");
    expect(matchAssistTopic("Mi hanno addebitato un pagamento che non ho fatto")?.id).toBe("bank-unauthorized");
    expect(matchAssistTopic("Il pacco non è mai arrivato")?.id).toBe("ecommerce-undelivered");
    expect(matchAssistTopic("La bolletta della luce è sbagliata")?.id).toBe("energy-bill");
    expect(matchAssistTopic("Eni Plenitude mi ha mandato una bolletta sbagliata")?.providerId).toBe("eni-plenitude");
    expect(matchAssistTopic("La bolletta del gas è sbagliata")?.id).toBe("energy-bill");
    expect(matchAssistTopic("Rimborso treno con 90 minuti di ritardo")?.id).toBe("rail-delay");
    expect(matchAssistTopic("Il mio volo ha fatto due ore di ritardo")?.id).toBe("flight-delay");
    expect(ASSIST_TOPICS.length).toBeGreaterThanOrEqual(40);
    expect(matchAssistTopic("Ryanair mi ha cancellato il volo")?.providerId).toBe("ryanair");
    expect(matchAssistTopic("easyJet ha perso la mia valigia")?.providerId).toBe("easyjet");
    expect(matchAssistTopic("Trenitalia mi ha fatto arrivare in ritardo")?.providerId).toBe("trenitalia");
    expect(matchAssistTopic("Amazon non mi ha consegnato il pacco")?.providerId).toBe("amazon");
    expect(matchAssistTopic("TIM continua a fatturarmi dopo la disdetta")?.providerId).toBe("tim");
    expect(matchAssistTopic("Enel mi ha mandato una bolletta doppia")?.providerId).toBe("enel-energia");
    expect(matchAssistTopic("Revolut ha addebitato un pagamento non autorizzato")?.providerId).toBe("revolut");
    expect(matchAssistTopic("DHL ha smarrito il pacco")?.providerId).toBe("dhl");
    // Parole comuni che in passato coincidevano con alias troppo corti:
    // non devono far attribuire una richiesta a un'azienda per errore.
    expect(matchAssistTopic("Il treno regionale è arrivato con tre giorni di ritardo")?.providerId).not.toBe("trenitalia");
    expect(matchAssistTopic("Ho ricevuto la prima fattura e non capisco il totale")?.providerId).not.toBe("prima");
    expect(matchAssistTopic("Ora ho un problema con il rinnovo del servizio")?.providerId).not.toBe("now");
    expect(matchAssistTopic("Ho tre addebiti sulla carta")?.providerId).not.toBe("windtre");
  });
});
