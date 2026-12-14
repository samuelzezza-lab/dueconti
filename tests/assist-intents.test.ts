import { describe, expect, it } from "vitest";
import { ASSIST_ALL_TOPICS, ASSIST_TRAINING_EXAMPLES, ASSIST_TOPICS, matchAssistTopic } from "../src/lib/assist-intents";
import { COMPANY_ISSUE_TOPICS, COMPANY_TOPIC_COUNT, PROVIDER_DIRECTORY } from "../src/lib/company-intents";
import { classify } from "../src/lib/assist-rules";

describe("Portale Italia intent catalog", () => {
  it("contains at least 500 distinct recognizable issue/provider topics", () => {
    expect(COMPANY_TOPIC_COUNT).toBeGreaterThanOrEqual(500);
    expect(ASSIST_ALL_TOPICS.length).toBeGreaterThanOrEqual(500);
    expect(new Set(COMPANY_ISSUE_TOPICS.map(item => item.id)).size).toBe(COMPANY_ISSUE_TOPICS.length);
    expect(PROVIDER_DIRECTORY.length).toBeGreaterThanOrEqual(70);
  });

  it("contains at least 1,000 distinct natural-language examples", () => {
    const unique = new Set(ASSIST_TRAINING_EXAMPLES.map(item => item.text));
    expect(ASSIST_TRAINING_EXAMPLES.length).toBeGreaterThanOrEqual(20_000);
    expect(unique.size).toBe(ASSIST_TRAINING_EXAMPLES.length);
  });

  it("maps every catalog example to its expected high-level intent", () => {
    for (const example of ASSIST_TRAINING_EXAMPLES) {
      expect(classify(example.text), example.text).toBe(example.kind);
    }
  });

  it("recognizes concrete refund topics and colloquial aliases", () => {
    expect(matchAssistTopic("Mi hanno perso la valigia durante il volo")?.id).toBe("flight-baggage");
    expect(matchAssistTopic("Mi hanno addebitato un pagamento che non ho fatto")?.id).toBe("bank-unauthorized");
    expect(matchAssistTopic("Il pacco non è mai arrivato")?.id).toBe("ecommerce-undelivered");
    expect(matchAssistTopic("La bolletta della luce è sbagliata")?.id).toBe("energy-bill");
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
  });
});
