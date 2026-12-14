export type LocalRuleAnswer = { answer: string; kind: "train" | "flight" } | null;

const euro = (value: string) => Number(value.replace(/\./g, "").replace(",", "."));

export function answerWithLocalRules(input: string): LocalRuleAnswer {
  const q = input.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, " ");
  const isTrain = /\b(treno|trenitalia|italo|ferroviari[oa])\b/.test(q);
  const isFlight = /\b(volo|aereo|ryanair|easyjet|ita airways|compagnia aerea)\b/.test(q);

  if (isTrain) {
    const delay = Number(q.match(/(\d{1,3})\s*(?:min|minuti)\b/)?.[1] || 0);
    if (!delay) return null;
    const rawPrice = q.match(/(?:€|euro)\s*(\d+(?:[.,]\d{1,2})?)|(\d+(?:[.,]\d{1,2})?)\s*(?:€|euro)/);
    const price = rawPrice ? euro(rawPrice[1] || rawPrice[2]) : null;
    const percentage = delay >= 120 ? 50 : delay >= 60 ? 25 : 0;
    const amount = price === null ? "" : ` Su un biglietto da ${price.toFixed(2)} €, la stima è ${(price * percentage / 100).toFixed(2)} €.`;
    return {
      kind: "train",
      answer: `Calcolo indicativo secondo il Regolamento UE 2021/782: con ${delay} minuti di ritardo, la compensazione ordinaria è ${percentage}% (25% tra 60 e 119 minuti; 50% da 120 minuti).${amount} Si applicano condizioni ed esclusioni: per esempio, la compensazione può non spettare se il ritardo era già previsto e comunicato prima dell'acquisto o se l'importo è inferiore alla soglia minima prevista. Verifica sempre le condizioni del vettore.`
    };
  }

  if (isFlight) {
    const delayMatch = q.match(/(\d{1,2})\s*ore?(?:\s*e\s*(\d{1,2})\s*min(?:uti)?)?|(\d{2,4})\s*min(?:uti)?/);
    const delayMinutes = delayMatch ? (delayMatch[3] ? Number(delayMatch[3]) : Number(delayMatch[1]) * 60 + Number(delayMatch[2] || 0)) : 0;
    const distance = Number(q.match(/(\d{3,5})\s*km\b/)?.[1] || 0);
    if (!delayMinutes || !distance) return null;
    const intraEu = /\\b(intra\\s*ue|interno\\s*ue|dentro\\s*(?:l[’']?ue|unione europea)|solo\\s*ue)\\b/.test(q);
    const extraEu = /\\b(extra\\s*ue|fuori\\s*(?:dall[’']?ue|dall[’']?unione europea)|non\\s*ue)\\b/.test(q);
    if (distance > 3500 && !intraEu && !extraEu) return null;
    const amount = distance <= 1500 ? 250 : distance <= 3500 || intraEu ? 400 : 600;
    const eligibleDelay = delayMinutes >= 180;
    return {
      kind: "flight",
      answer: `Stima preliminare ai sensi del Regolamento CE 261/2004: tratta indicata ${distance.toLocaleString("it-IT")} km, ritardo ${delayMinutes} minuti. ${eligibleDelay ? `La soglia delle 3 ore è raggiunta; la compensazione standard potenziale è ${amount} € per passeggero.` : "Il ritardo indicato è inferiore alle 3 ore: in via ordinaria non matura la compensazione pecuniaria per ritardo."} La distanza va calcolata in linea d'aria e contano il ritardo all'arrivo, la tratta, la responsabilità del vettore, le circostanze eccezionali e le eventuali riprotezioni. Non è una decisione sull'ammissibilità del reclamo.`
    };
  }

  return null;
}
