"use client";

import { useMemo, useState } from "react";
import {
  buildProfessionalDraftPrompt,
  buildProfessionalDraftText,
  getProfessionalTemplates,
} from "@/lib/professional-document-templates";

export default function ProfessionalDocumentBuilder({
  sectorId,
  sector,
  profession,
  initialTemplate,
  onUseInChat,
  onClose,
}: {
  sectorId: string;
  sector: string;
  profession: string;
  initialTemplate?: string;
  onUseInChat: (content: string) => void;
  onClose: () => void;
}) {
  const templates = useMemo(() => getProfessionalTemplates(sectorId), [sectorId]);
  const [templateId, setTemplateId] = useState(initialTemplate && templates.some((t) => t.id === initialTemplate) ? initialTemplate : templates[0].id);
  const template = templates.find((item) => item.id === templateId) ?? templates[0];
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  function downloadDraft() {
    const text = buildProfessionalDraftText({ sector, profession, template, values });
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = template.id + "-bozza.txt";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function sendToAssistant() {
    const hasContent = template.fields.some((field) => values[field.id]?.trim());
    if (!hasContent) {
      setError("Inserisci almeno un'informazione per preparare il documento.");
      return;
    }
    setError("");
    onUseInChat(buildProfessionalDraftPrompt({ sector, profession, template, values }));
    onClose();
  }

  return (
    <section className="work-quote-builder work-document-builder" aria-label="Generatore documenti professionali">
      <div className="work-quote-heading">
        <div><span className="work-eyebrow">DOCUMENTI PROFESSIONALI</span><h2>Crea un documento di lavoro</h2><p>Modelli specifici per {sector.toLowerCase()} · {profession}. I campi vuoti saranno segnalati come mancanti.</p></div>
        <button type="button" onClick={onClose}>Chiudi ×</button>
      </div>
      <label className="work-document-template">Tipo di documento
        <select value={templateId} onChange={(event) => { setTemplateId(event.target.value); setValues({}); setError(""); }}>
          {templates.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
        <small>{template.description}</small>
      </label>
      <div className="work-document-fields">
        {template.fields.map((field) => (
          <label key={field.id}>{field.label}
            <textarea rows={field.id === "context" || field.id === "activities" || field.id === "message" ? 4 : 2}
              value={values[field.id] ?? ""}
              onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))}
              maxLength={4000}
              placeholder={field.placeholder}/>
          </label>
        ))}
      </div>
      {error && <p className="work-quote-error" role="alert">{error}</p>}
      <p className="work-quote-warning">Non inserire dati personali o riservati non necessari. La bozza non certifica conformità, sicurezza o validità professionale e deve essere verificata prima dell'uso.</p>
      <div className="work-document-builder-actions">
        <button type="button" onClick={downloadDraft}>↓ Scarica bozza (.txt)</button>
        <button type="button" className="work-quote-submit" onClick={sendToAssistant}>Completa con l'assistente AI →</button>
      </div>
    </section>
  );
}
