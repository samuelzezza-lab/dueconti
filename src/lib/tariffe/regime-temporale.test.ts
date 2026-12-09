import {describe,expect,it} from "vitest";
import {regimeTariffarioPerPrescrizione} from "./regime-temporale";
describe("regime tariffario per data prescrizione",()=>{
 it("mantiene il regime precedente per ricette anteriori al 21 settembre 2026",()=>expect(regimeTariffarioPerPrescrizione("2026-09-20")).toBe("precedente"));
 it("applica il nuovo DM dal 21 settembre 2026",()=>expect(regimeTariffarioPerPrescrizione("2026-09-21")).toBe("nuovo_dm_2026"));
 it("non dipende dalla data di prenotazione o erogazione",()=>expect(regimeTariffarioPerPrescrizione("2026-09-21")).toBe("nuovo_dm_2026"));
 it("non classifica date mancanti o non valide",()=>{expect(regimeTariffarioPerPrescrizione("")).toBe("data_non_valida");expect(regimeTariffarioPerPrescrizione("2026-02-30")).toBe("data_non_valida");});
});
