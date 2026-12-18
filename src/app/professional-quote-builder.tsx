"use client";

import { useMemo, useState } from "react";
import {
  calculateProfessionalQuote,
  formatProfessionalQuote,
  type QuoteLine,
} from "@/lib/professional-quote";

export default function ProfessionalQuoteBuilder({
  sector,
  profession,
  onUseInChat,
  onClose,
}: {
  sector: string;
  profession: string;
  onUseInChat: (content: string) => void;
  onClose: () => void;
}) {
  const [client, setClient] = useState("");
  const [title, setTitle] = useState("Preventivo");
  const [vatRate, setVatRate] = useState("22");
  const [lines, setLines] = useState<QuoteLine[]>([
    { description: "", quantity: 1, unitPrice: 0 },
  ]);
  const [error, setError] = useState("");
  const totals = useMemo(() => {
    try {
      return calculateProfessionalQuote(lines, Number(vatRate));
    } catch {
      return null;
    }
  }, [lines, vatRate]);

  function updateLine(index: number, patch: Partial<QuoteLine>) {
    setLines((current) => current.map((line, i) => i === index ? { ...line, ...patch } : line));
  }

  function useQuote() {
    try {
      const result = calculateProfessionalQuote(lines, Number(vatRate));
      const document = formatProfessionalQuote(title, client, result);
      onUseInChat(
        "Prepara il documento finale usando questi importi già calcolati. Non modificare quantità, prezzi, imponibile, aliquota o totale; segnala solo dati e condizioni mancanti.\n\n" +
        "Settore: " + sector + "\nProfessione: " + profession + "\n\n" + document,
      );
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Controlla i dati inseriti.");
    }
  }

  return (
    <section className="work-quote-builder" aria-label="Generatore preventivi">
      <div className="work-quote-heading">
        <div><span className="work-eyebrow">STRUMENTO OPERATIVO</span><h2>Genera un preventivo</h2><p>Gli importi sono calcolati con formule deterministiche, non stimati dall'AI.</p></div>
        <button type="button" onClick={onClose}>Chiudi ×</button>
      </div>
      <div className="work-quote-fields">
        <label>Titolo preventivo<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100}/></label>
        <label>Cliente (facoltativo)<input value={client} onChange={(event) => setClient(event.target.value)} maxLength={120} placeholder="Nome cliente o azienda"/></label>
      </div>
      <div className="work-quote-lines">
        <div className="work-quote-line-heading"><b>Voci e prezzi inseriti da te</b><button type="button" onClick={() => setLines((current) => [...current, { description: "", quantity: 1, unitPrice: 0 }])}>+ Aggiungi voce</button></div>
        {lines.map((line, index) => (
          <div className="work-quote-line" key={index}>
            <label>Descrizione<input value={line.description} onChange={(event) => updateLine(index, { description: event.target.value })} maxLength={160} placeholder="Materiali, lavorazione..."/></label>
            <label>Quantità<input type="number" min="0.01" step="0.01" value={line.quantity} onChange={(event) => updateLine(index, { quantity: Number(event.target.value) })}/></label>
            <label>Prezzo unitario (€)<input type="number" min="0" step="0.01" value={line.unitPrice} onChange={(event) => updateLine(index, { unitPrice: Number(event.target.value) })}/></label>
            <button type="button" aria-label={"Rimuovi voce " + (index + 1)} disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((_, i) => i !== index))}>Rimuovi</button>
          </div>
        ))}
      </div>
      <div className="work-quote-summary">
        <label>Aliquota IVA (%)<input type="number" min="0" max="100" step="0.1" value={vatRate} onChange={(event) => setVatRate(event.target.value)}/></label>
        <div><span>Imponibile</span><b>{totals ? totals.subtotal.toLocaleString("it-IT", { style: "currency", currency: "EUR" }) : "—"}</b></div>
        <div><span>IVA</span><b>{totals ? totals.vat.toLocaleString("it-IT", { style: "currency", currency: "EUR" }) : "—"}</b></div>
        <div className="work-quote-total"><span>Totale</span><b>{totals ? totals.total.toLocaleString("it-IT", { style: "currency", currency: "EUR" }) : "—"}</b></div>
      </div>
      <p className="work-quote-warning">L'aliquota IVA non viene scelta automaticamente: verifica regime fiscale, natura dell'operazione, eventuali esenzioni e condizioni applicabili con il professionista competente.</p>
      {error && <p className="work-quote-error" role="alert">{error}</p>}
      <button type="button" className="work-quote-submit" onClick={useQuote}>Usa il preventivo nella chat AI →</button>
    </section>
  );
}
