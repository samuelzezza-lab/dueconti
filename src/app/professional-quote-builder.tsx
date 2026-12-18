"use client";

import { useEffect, useMemo, useState } from "react";
import {
  calculateProfessionalQuote,
  formatProfessionalQuote,
  type QuoteLine,
} from "@/lib/professional-quote";

type ContactOption = { id: string; display_name: string; company: string | null };
export type ProfessionalQuoteRecord = {
  id: string;
  contact_id: string | null;
  sector: string;
  title: string;
  lines: QuoteLine[];
  vat_rate: number;
  subtotal: number;
  vat: number;
  total: number;
  currency: string;
  status: "draft" | "sent" | "accepted" | "rejected";
};

export default function ProfessionalQuoteBuilder({
  sector,
  sectorId,
  profession,
  organizationId,
  token,
  initialQuote,
  onSavedQuote,
  onUseInChat,
  onClose,
}: {
  sector: string;
  sectorId: string;
  profession: string;
  organizationId: string | null;
  token: string;
  initialQuote?: ProfessionalQuoteRecord | null;
  onSavedQuote?: (quote: ProfessionalQuoteRecord) => void;
  onUseInChat: (content: string) => void;
  onClose: () => void;
}) {
  const [client, setClient] = useState("");
  const [contactId, setContactId] = useState("");
  const [contacts, setContacts] = useState<ContactOption[]>([]);
  const [title, setTitle] = useState("Preventivo");
  const [vatRate, setVatRate] = useState("");
  const [lines, setLines] = useState<QuoteLine[]>([
    { description: "", quantity: 1, unitPrice: 0 },
  ]);
  const [savedId, setSavedId] = useState<string | null>(initialQuote?.id ?? null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const totals = useMemo(() => {
    try {
      return vatRate.trim() ? calculateProfessionalQuote(lines, Number(vatRate)) : null;
    } catch {
      return null;
    }
  }, [lines, vatRate]);

  useEffect(() => {
    if (!organizationId || !token) return;
    let active = true;
    fetch("/api/medora/professional-crm?organizationId=" + encodeURIComponent(organizationId) + "&sector=" + encodeURIComponent(sectorId), {
      headers: { authorization: "Bearer " + token }, cache: "no-store",
    }).then(async response => {
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error ?? "Rubrica clienti non disponibile.");
      if (active) setContacts((result.contacts ?? []) as ContactOption[]);
    }).catch(caught => { if (active) setError(caught instanceof Error ? caught.message : "Impossibile caricare i clienti."); });
    return () => { active = false; };
  }, [organizationId, token, sectorId]);

  useEffect(() => {
    if (!initialQuote) return;
    setSavedId(initialQuote.id);
    setTitle(initialQuote.title);
    setContactId(initialQuote.contact_id ?? "");
    setVatRate(String(initialQuote.vat_rate));
    setLines(initialQuote.lines.map(line => ({ description: line.description, quantity: line.quantity, unitPrice: line.unitPrice })));
    setNotice("Preventivo salvato caricato. Puoi modificarlo e salvare una nuova versione.");
  }, [initialQuote]);

  function updateLine(index: number, patch: Partial<QuoteLine>) {
    setLines((current) => current.map((line, i) => i === index ? { ...line, ...patch } : line));
  }

  function selectedClientName() {
    return contacts.find(contact => contact.id === contactId)?.display_name ?? client;
  }

  async function saveQuote() {
    if (!organizationId || !token) { setError("Accedi e seleziona uno studio per salvare il preventivo."); return; }
    if (!vatRate.trim()) { setError("Inserisci l’aliquota IVA corretta dopo averla verificata."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/medora/professional-quotes?organizationId=" + encodeURIComponent(organizationId), {
        method: savedId ? "PATCH" : "POST",
        headers: { authorization: "Bearer " + token, "content-type": "application/json" },
        body: JSON.stringify({ ...(savedId ? { id: savedId } : {}), title, sector: sectorId, contactId: contactId || null, lines, vatRate }),
      });
      const result = await response.json().catch(() => null) as { quote?: ProfessionalQuoteRecord; error?: string } | null;
      if (!response.ok || !result?.quote) throw new Error(result?.error ?? "Salvataggio non riuscito.");
      setSavedId(result.quote.id);
      onSavedQuote?.(result.quote);
      setNotice("Preventivo salvato nell'archivio dello studio. Puoi riaprirlo dal gestionale.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Salvataggio non riuscito.");
    } finally { setSaving(false); }
  }

  function useQuote() {
    try {
      if (!vatRate.trim()) throw new Error("Inserisci l’aliquota IVA corretta dopo averla verificata.");
      const result = calculateProfessionalQuote(lines, Number(vatRate));
      const document = formatProfessionalQuote(title, selectedClientName(), result);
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
        <div><span className="work-eyebrow">STRUMENTO OPERATIVO</span><h2>{savedId ? "Modifica preventivo" : "Genera un preventivo"}</h2><p>Scrivi cosa hai fatto e quanto costa. Il totale lo calcolo io, senza errori.</p></div>
        </div>
      <div className="work-quote-fields">
        <label>Titolo del preventivo<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100}/></label>
        <label>Cliente<select value={contactId} onChange={event => setContactId(event.target.value)}><option value="">Nessun cliente</option>{contacts.map(contact => <option key={contact.id} value={contact.id}>{contact.display_name}{contact.company ? " · " + contact.company : ""}</option>)}</select></label>
        {!contactId && <label>Nome cliente (facoltativo)<input value={client} onChange={(event) => setClient(event.target.value)} maxLength={120} placeholder="Nome cliente o azienda"/></label>}
      </div>
      <div className="work-quote-lines">
        <div className="work-quote-line-heading"><b>Cosa hai fatto e quanto costa</b><button type="button" onClick={() => setLines((current) => [...current, { description: "", quantity: 1, unitPrice: 0 }])} disabled={lines.length >= 50}>+ Aggiungi un'altra voce</button></div>
        {lines.map((line, index) => (
          <div className="work-quote-line" key={index}>
            <label>Descrizione<input value={line.description} onChange={(event) => updateLine(index, { description: event.target.value })} maxLength={160} placeholder="Materiali, lavorazione..."/></label>
            <label>Quantità<input type="number" min="0.01" step="0.01" value={line.quantity} onChange={(event) => updateLine(index, { quantity: Number(event.target.value) })}/></label>
            <label>Prezzo di una unità (€)<input type="number" min="0" step="0.01" value={line.unitPrice} onChange={(event) => updateLine(index, { unitPrice: Number(event.target.value) })}/></label>
            <button type="button" aria-label={"Rimuovi voce " + (index + 1)} disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((_, i) => i !== index))}>Rimuovi</button>
          </div>
        ))}
      </div>
      <div className="work-quote-summary">
        <label>Aliquota IVA (%)<input type="number" min="0" max="100" step="0.1" value={vatRate} onChange={(event) => setVatRate(event.target.value)} placeholder="Inserisci dopo verifica" required/></label>
        <div><span>Imponibile</span><b>{totals ? totals.subtotal.toLocaleString("it-IT", { style: "currency", currency: "EUR" }) : "—"}</b></div>
        <div><span>IVA</span><b>{totals ? totals.vat.toLocaleString("it-IT", { style: "currency", currency: "EUR" }) : "—"}</b></div>
        <div className="work-quote-total"><span>Totale</span><b>{totals ? totals.total.toLocaleString("it-IT", { style: "currency", currency: "EUR" }) : "—"}</b></div>
      </div>
      <p className="work-quote-warning">L'aliquota IVA non viene scelta automaticamente: verifica regime fiscale, natura dell'operazione, eventuali esenzioni e condizioni applicabili con il professionista competente.</p>
      {error && <p className="work-quote-error" role="alert">{error}</p>}
      {notice && <p className="work-crm-notice" role="status">{notice}</p>}
      <div className="work-quote-actions">
        <button type="button" className="work-quote-submit" onClick={() => void saveQuote()} disabled={saving || !totals}>{saving ? "Salvataggio…" : savedId ? "Aggiorna preventivo" : "Salva"}</button>
        <button type="button" className="work-quote-submit secondary" onClick={useQuote} disabled={!totals}>Scrivi il testo con l'assistente</button>
      </div>
    </section>
  );
}
