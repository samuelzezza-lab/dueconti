export type LocalRuleAnswer = { answer: string; kind: "train" | "flight" } | null;

function parseItalianNumber(value: string): number {
  const raw = value.trim().replace(/\s/g, "");
  const comma = raw.lastIndexOf(",");
  const dot = raw.lastIndexOf(".");
  let normalized = raw;
  if (comma >= 0 && dot >= 0) {
    normalized = comma > dot
      ? raw.replace(/\./g, "").replace(",", ".")
      : raw.replace(/,/g, "");
  } else if (comma >= 0) {
    normalized = raw.replace(",", ".");
  } else if (dot >= 0) {
    const decimals = raw.length - dot - 1;
    normalized = decimals === 3 ? raw.replace(/\./g, "") : raw;
  }
  return Number(normalized);
}

function parseDistance(value: string): number {
  return Number(value.replace(/[.,\s]/g, ""));
}

export function answerWithLocalRules(input: string): LocalRuleAnswer {
  const q = input.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, " ");

  const isTrain = /\b(treno|trenitalia|italo|ferroviari[oa])\b/.test(q);
  const isFlight = /\b(volo|aereo|ryanair|easyjet|ita airways|compagnia aerea)\b/.test(q);

  if (isTrain) {
    const delay = Number(q.match(/(\d{1,3})\s*(?:min|minuti)\b/)?.[1] || 0);
    if (!delay) return null;
    const rawPrice = q.match(/(?:€|euro)\s*(\d+(?:[.,]\d{1,3})*)|(\d+(?:[.,]\d{1,3})*)\s*(?:€|euro)/);
    const price = rawPrice ? parseItalianNumber(rawPrice[1] || rawPrice[2]) : null;
    const percentage = delay >= 120 ? 50 : delay >= 60 ? 25 : 0;
    let amount = "";
    if (price !== null) {
      const calculated = price * percentage / 100;
      amount = calculated > 0 && calculated < 4
        ? ` Il calcolo percentuale sarebbe ${calculated.toFixed(2)} €, ma normalmente non viene corrisposto perché inferiore alla soglia minima di 4 €.`
        : ` Su un biglietto da ${price.toFixed(2)} €, la stima è ${calculated.toFixed(2)} €.`;
    }
    return {
      kind: "train",
      answer: `Calcolo indicativo secondo il Regolamento UE 2021/782: con ${delay} minuti di ritardo, la compensazione ordinaria è ${percentage}% (25% tra 60 e 119 minuti; 50% da 120 minuti).${amount} Si applicano condizioni ed esclusioni: contano il ritardo all'arrivo, il titolo di viaggio e le condizioni del vettore. Verifica sempre il caso concreto.`
    };
  }

  if (isFlight) {
    const delayMatch = q.match(/(\d{1,2})\s*ore?(?:\s*e\s*(\d{1,2})\s*min(?:uti)?)?|(\d{2,4})\s*min(?:uti)?/);
    const delayMinutes = delayMatch ? (delayMatch[3] ? Number(delayMatch[3]) : Number(delayMatch[1]) * 60 + Number(delayMatch[2] || 0)) : 0;
    const rawDistance = q.match(/(\d{1,2}(?:[.,\s]\d{3})+|\d{3,5})\s*km\b/)?.[1];
    const distance = rawDistance ? parseDistance(rawDistance) : 0;
    if (!delayMinutes || !distance) return null;
    const intraEu = /\b(intra[\s-]*ue|interno[\s-]*ue|dentro\s*(?:l[’']?ue|unione europea)|solo[\s-]*ue)\b/.test(q);
    const extraEu = /\b(extra[\s-]*ue|fuori\s*(?:dall[’']?ue|dall[’']?unione europea)|non[\s-]*ue)\b/.test(q);
    if (distance > 3500 && !intraEu && !extraEu) return null;
    const amount = distance <= 1500 ? 250 : distance <= 3500 || intraEu ? 400 : 600;
    const eligibleDelay = delayMinutes >= 180;
    return {
      kind: "flight",
      answer: `Stima preliminare ai sensi del Regolamento CE 261/2004: tratta indicata ${distance.toLocaleString("it-IT")} km, ritardo ${delayMinutes} minuti. ${eligibleDelay ? `Se questo è il ritardo effettivo all'arrivo e ricorrono le altre condizioni, la compensazione standard potenziale è ${amount} € per passeggero.` : "Il ritardo indicato è inferiore alle 3 ore: in via ordinaria non matura la compensazione pecuniaria per ritardo."} La distanza va calcolata in linea d'aria e contano la tratta, la responsabilità del vettore, le circostanze eccezionali e le eventuali riprotezioni. Non è una decisione sull'ammissibilità del reclamo.`
    };
  }

  return null;
}
