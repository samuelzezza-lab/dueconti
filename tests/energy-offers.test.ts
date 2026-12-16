import { describe, expect, it } from "vitest";
import { estimateFixedSellerCost, type EnergyOfferData } from "../src/lib/energy-offers";

const offer = (overrides: Partial<EnergyOfferData> = {}): EnergyOfferData => ({
  commodity: "E",
  codice_offerta: "offer-1",
  partita_iva_venditore: "12345678901",
  nome_offerta: "Test",
  tipo_cliente: "01",
  tipo_prezzo: "01",
  data_fine: "2027-01-01",
  data_fonte: "2026-12-09",
  fonte_url: "https://www.ilportaleofferte.it/",
  contatti: {},
  componenti: [
    { nome: "Quota comm.", macroarea: "01", descrizione: null, prezzi: [{ prezzo: 120, unita: "01", fascia: null }] },
    { nome: "Prezzo energia", macroarea: "04", descrizione: null, prezzi: [{ prezzo: 0.15, unita: "03", fascia: "01" }] },
  ],
  ...overrides,
});

describe("estimateFixedSellerCost", () => {
  it("stima la sola parte vendita per una luce fissa monoraria", () => {
    expect(estimateFixedSellerCost(offer(), 2700, 1400)).toEqual({ annualTotal: 525, annualFixed: 120, variableCost: 405 });
  });
  it("stima la sola parte vendita per il gas", () => {
    const gas = offer({ commodity: "G", componenti: [
      { nome: "Quota fissa", macroarea: "01", descrizione: null, prezzi: [{ prezzo: 96, unita: "01", fascia: null }] },
      { nome: "Materia gas", macroarea: "04", descrizione: null, prezzi: [{ prezzo: 0.42, unita: "04", fascia: null }] },
    ] });
    expect(estimateFixedSellerCost(gas, 2700, 1400)?.annualTotal).toBeCloseTo(684);
  });
  it("non inventa una stima per offerte variabili", () => {
    expect(estimateFixedSellerCost(offer({ tipo_prezzo: "02" }), 2700, 1400)).toBeNull();
  });
  it("non confronta offerte multi-fascia o a scaglioni con un profilo semplificato", () => {
    const multi = offer({ componenti: [{ nome: "Energia", macroarea: "04", descrizione: null, prezzi: [
      { prezzo: 0.1, unita: "03", fascia: "01" }, { prezzo: 0.12, unita: "03", fascia: "02" }, { prezzo: 0.13, unita: "03", fascia: "03" },
    ] }] });
    expect(estimateFixedSellerCost(multi, 2700, 1400)).toBeNull();
  });
});
