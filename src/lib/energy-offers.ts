export type EnergyOfferData = {
  commodity: "E" | "G" | "D";
  codice_offerta: string;
  partita_iva_venditore: string;
  nome_offerta: string | null;
  tipo_cliente: string | null;
  tipo_prezzo: string | null;
  data_fine: string | null;
  data_fonte: string;
  fonte_url: string;
  contatti: { sito?: string | null; pagina_offerta?: string | null };
  componenti: Array<{
    nome: string | null;
    macroarea: string | null;
    descrizione: string | null;
    prezzi: Array<{ fascia: string | null; prezzo: number | null; unita: string | null; consumo_da?: number | null; consumo_a?: number | null; periodo?: unknown }>;
  }>;
};

export type EnergyEstimate = { annualTotal: number; annualFixed: number; variableCost: number } | null;

export function estimateFixedSellerCost(offer: EnergyOfferData, electricityKwh: number, gasSmc: number): EnergyEstimate {
  if (offer.commodity === "D" || offer.tipo_prezzo !== "01" || !offer.componenti.length) return null;
  const consumption = offer.commodity === "E" ? electricityKwh : gasSmc;
  const variableUnit = offer.commodity === "E" ? "03" : "04";
  let annualFixed = 0;
  let variableCost = 0;
  let recognized = 0;

  for (const component of offer.componenti) {
    if (!["01", "02", "04"].includes(component.macroarea ?? "")) continue;
    if (!component.prezzi.length) continue;
    if (component.prezzi.length > 1) return null;
    const price = component.prezzi[0];
    if (price.prezzo === null || !Number.isFinite(Number(price.prezzo))) return null;
    if (price.periodo || price.consumo_da !== null && price.consumo_da !== undefined || price.consumo_a !== null && price.consumo_a !== undefined) return null;
    if (price.unita === "01") {
      annualFixed += Number(price.prezzo);
      recognized++;
    } else if (price.unita === variableUnit) {
      variableCost += Number(price.prezzo) * consumption;
      recognized++;
    } else {
      return null;
    }
  }

  if (!recognized) return null;
  const annualTotal = annualFixed + variableCost;
  if (!Number.isFinite(annualTotal) || annualTotal < 0) return null;
  return { annualTotal, annualFixed, variableCost };
}
