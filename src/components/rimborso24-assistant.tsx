"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { answerWithLocalRules } from "../lib/client-rules";
import { readJsonResponse } from "../lib/read-json-response";
import { getRefundLawReferences } from "../lib/refund-law-library";
import { getCompanyPolicyReferences } from "../lib/company-policy-library";
import { matchAssistTopic } from "../lib/assist-intents";

type SearchResult = { title: string; url: string; snippet: string; official?: boolean; accessLabel?: string };
type LegalReference = { id: string; title: string; authority: string; legalBasis: string; url: string; principle: string; caveat: string };
type CompanyPolicyReference = { id: string; company: string; title: string; authority: string; url: string; scope: string; caveat: string };
type Message = { role: "user" | "assistant"; text: string; results?: SearchResult[]; legalReferences?: LegalReference[]; companyPolicyReferences?: CompanyPolicyReference[]; note?: string; limitation?: string; checkedAt?: string };

const suggestions = ["Trova offerte per un volo Roma–Londra a gennaio", "Cerca come prenotare una visita cardiologica a Torino", "Il mio treno è arrivato con 90 minuti di ritardo: cosa mi spetta?", "Trova il canale reclami ufficiale di Enel Energia"];

export default function Rimborso24Assistant() {
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", text: "Ciao! Sono l’assistente di Portale Italia. Posso cercare offerte e pagine ufficiali per appuntamenti, aiutarti con reclami e calcoli. Scrivi cosa ti serve: cercherò sul web e ti mostrerò i collegamenti verificabili." }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const chat = chatRef.current;
    if (chat) chat.scrollTop = chat.scrollHeight;
  }, [messages, loading]);

  async function send(text: string) {
    const value = text.trim();
    if (!value || loading) return;
    setMessages(old => [...old, { role: "user", text: value }]);
    setInput("");
    const localAnswer = answerWithLocalRules(value);
    if (localAnswer) {
      const matchedTopic = matchAssistTopic(value);
      const lawTopicId = matchedTopic?.id?.split(":").pop() || (localAnswer.kind === "train" ? "rail-delay" : "flight-delay");
      setMessages(old => [...old, { role: "assistant", text: localAnswer.answer, legalReferences: getRefundLawReferences(lawTopicId), companyPolicyReferences: getCompanyPolicyReferences(matchedTopic?.providerId), limitation: "Calcolo eseguito nel browser: non consuma richieste AI. Stima informativa, da verificare sulle condizioni del vettore." }]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/assist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: value }), signal: AbortSignal.timeout(25000) });
      const data = await readJsonResponse(response);
      if (!response.ok) throw new Error(data.error || "Richiesta non riuscita.");
      setMessages(old => [...old, { role: "assistant", text: data.answer, results: data.results || [], legalReferences: data.legalReferences || [], companyPolicyReferences: data.companyPolicyReferences || [], note: data.searchNote, limitation: data.limitations, checkedAt: data.checkedAt }]);
    } catch (error) {
      const message = error instanceof Error && error.name === "TimeoutError"
        ? "La ricerca sta impiegando troppo tempo. Riprova tra poco."
        : error instanceof Error ? error.message : "Errore temporaneo. Riprova.";
      setMessages(old => [...old, { role: "assistant", text: message }]);
    } finally { setLoading(false); }
  }

  function submit(e: FormEvent) { e.preventDefault(); void send(input); }

  return <section className="r24-assistant" id="assistente">
    <div className="r24-assistant-head"><div><div className="r24-kicker">ASSISTENTE DI RICERCA · SU RICHIESTA</div><h2>Chiedi a Portale Italia</h2><p>Regole e calcoli semplici direttamente nel browser; ricerca web e AI solo quando servono. Nessun prezzo o appuntamento inventato.</p></div><span className="r24-live"><i/> RICERCA SU RICHIESTA</span></div>
    <div className="r24-chat" ref={chatRef} aria-live="polite">
      {messages.map((m, i) => <article key={i} className={"r24-message " + m.role}><div className="r24-message-role">{m.role === "user" ? "TU" : "PORTALE ITALIA"}</div><p>{m.text}</p>
        {m.results?.length ? <div className="r24-results"><b>Risultati trovati sul web</b>{m.results.map((r, n) => <a key={r.url + n} href={r.url} target="_blank" rel="noopener noreferrer"><strong>{r.title}</strong><span>{r.snippet}</span>{r.accessLabel ? <small className="r24-access-label">{r.accessLabel}</small> : null}<small>{r.official ? "Fonte istituzionale" : new URL(r.url).hostname} ↗</small></a>)}</div> : null}
        {m.legalReferences?.length ? <div className="r24-results"><b>Norme e fonti ufficiali da consultare</b>{m.legalReferences.map(ref => <a key={ref.id} href={ref.url} target="_blank" rel="noopener noreferrer"><strong>{ref.title}</strong><span>{ref.legalBasis} · {ref.authority}</span><span>{ref.principle}</span><small>Apri la fonte ufficiale ↗</small></a>)}</div> : null}
        {m.companyPolicyReferences?.length ? <div className="r24-results"><b>Condizioni ufficiali della compagnia</b>{m.companyPolicyReferences.map(ref => <a key={ref.id} href={ref.url} target="_blank" rel="noopener noreferrer"><strong>{ref.company} — {ref.title}</strong><span>{ref.scope}</span><small>Pagina ufficiale · verificata il 14/12/2026 ↗</small></a>)}</div> : null}
        {m.note ? <p className="r24-search-note">{m.note}</p> : null}
        {m.limitation ? <small className="r24-limitation">{m.limitation}</small> : null}
        {m.checkedAt ? <small className="r24-checked">Ricerca eseguita: {new Date(m.checkedAt).toLocaleString("it-IT")}</small> : null}
      </article>)}
      {loading ? <div className="r24-typing"><i/><i/><i/> Sto cercando fonti e risultati pubblici…</div> : null}
    </div>
    <div className="r24-suggestions">{suggestions.map(s => <button key={s} onClick={() => void send(s)} disabled={loading}>{s}</button>)}</div>
    <form className="r24-chat-form" onSubmit={submit}><input value={input} onChange={e => setInput(e.target.value)} placeholder="Es. Trova un appuntamento in una struttura a Bologna…" maxLength={700} aria-label="Scrivi la tua richiesta"/><button className="r24-primary" disabled={loading || input.trim().length < 3}>Invia richiesta →</button></form>
    <p className="r24-chat-foot">I calcoli standard vengono eseguiti sul tuo dispositivo senza chiamare l'AI. Le domande complesse possono usare Workers AI; ricerche e disponibilità dipendono dai servizi esterni. Non accede ad agende private, non effettua prenotazioni e non invia reclami al posto tuo.</p>
  </section>;
}
