export const DATA_DECORRENZA_NOMENCLATORE_2026 = "2026-09-21" as const;
export type RegimeTariffario = "precedente" | "nuovo_dm_2026" | "data_non_valida";
export function regimeTariffarioPerPrescrizione(dataPrescrizione: string): RegimeTariffario {
 if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(dataPrescrizione)) return "data_non_valida";
 const parsed=new Date(dataPrescrizione+"T00:00:00.000Z");
 if(Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0,10)!==dataPrescrizione) return "data_non_valida";
 return dataPrescrizione < DATA_DECORRENZA_NOMENCLATORE_2026 ? "precedente" : "nuovo_dm_2026";
}
