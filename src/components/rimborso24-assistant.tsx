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
type ActionPlan = { title:string; objective:string; steps:string[]; evidence:string[]; allowedActions:string[]; blockedActions:string[]; consentText:string; draft:string|null; requiresUserConfirmation:boolean };
type KnowledgeSource = { id:string; title:string; authority:string; basis:string; url:string; applies:string; limitation:string };
type Message = { role: "user" | "assistant"; text: string; bookingCategory?:"STANDARD"|"HEALTH"|null; bookingAvailable?:boolean; results?: SearchResult[]; legalReferences?: LegalReference[]; companyPolicyReferences?: CompanyPolicyReference[]; actionPlan?:ActionPlan; knowledgeSources?:KnowledgeSource[]; knowledgeDirectories?:KnowledgeSource[]; note?: string; limitation?: string; checkedAt?: string };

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
      setMessages(old => [...old, { role: "assistant", text: data.answer, bookingCategory:data.bookingCategory||null, bookingAvailable:data.bookingAvailable===true, results: data.results || [], legalReferences: data.legalReferences || [], companyPolicyReferences: data.companyPolicyReferences || [], actionPlan:data.actionPlan||undefined, knowledgeSources:data.serviceKnowledge?.sources||[], knowledgeDirectories:data.serviceKnowledge?.directories||[], note: data.searchNote, limitation: data.limitations, checkedAt: data.checkedAt }]);
    } catch (error) {
      const message = error instanceof Error && error.name === "TimeoutError"
        ? "La ricerca sta impiegando troppo tempo. Riprova tra poco."
        : error instanceof Error ? error.message : "Errore temporaneo. Riprova.";
      setMessages(old => [...old, { role: "assistant", text: message }]);
    } finally { setLoading(false); }
  }

  function submit(e: FormEvent) { e.preventDefault(); void send(input); }

  return <section className="r24-assistant" id="assistente">
    <div className="r24-assistant-head"><div><div className="r24-kicker">ASSISTENTE OPERATIVO GUIDATO · SU RICHIESTA</div><h2>Chiedi a Portale Italia</h2><p>Fonti, procedure e passaggi operativi verificabili per aiutarti ad agire.</p></div><span className="r24-live"><i/> FONTI E PROCEDURE</span></div>
    <div className="r24-chat" ref={chatRef} aria-live="polite">
      {messages.map((m, i) => <article key={i} className={"r24-message " + m.role}><div className="r24-message-role">{m.role === "user" ? "TU" : "PORTALE ITALIA"}</div><p>{m.text}</p>
        {m.bookingCategory ? <div className="r24-limitation"><strong>Categoria riconosciuta: {m.bookingCategory === "HEALTH" ? "SANITÀ" : "SERVIZI STANDARD"}.</strong> {m.bookingAvailable ? "È disponibile un connettore autorizzato per questo servizio." : "Non è ancora disponibile un connettore autorizzato per prenotare questo servizio. Non ti chiediamo dati personali né consensi inutili: puoi usare il canale ufficiale qui sotto."}</div> : null}
        {m.results?.length ? <div className="r24-results"><b>Risultati trovati sul web</b>{m.results.map((r, n) => <a key={r.url + n} href={r.url} target="_blank" rel="noopener noreferrer"><strong>{r.title}</strong><span>{r.snippet}</span>{r.accessLabel ? <small className="r24-access-label">{r.accessLabel}</small> : null}<small>{r.official ? "Fonte istituzionale" : new URL(r.url).hostname} ↗</small></a>)}</div> : null}
        {m.legalReferences?.length ? <div className="r24-results"><b>Norme e fonti ufficiali da consultare</b>{m.legalReferences.map(ref => <a key={ref.id} href={ref.url} target="_blank" rel="noopener noreferrer"><strong>{ref.title}</strong><span>{ref.legalBasis} · {ref.authority}</span><span>{ref.principle}</span><small>Apri la fonte ufficiale ↗</small></a>)}</div> : null}
        {m.companyPolicyReferences?.length ? <div className="r24-results"><b>Condizioni ufficiali della compagnia</b>{m.companyPolicyReferences.map(ref => <a key={ref.id} href={ref.url} target="_blank" rel="noopener noreferrer"><strong>{ref.company} — {ref.title}</strong><span>{ref.scope}</span><small>Pagina ufficiale · verificata il 14/12/2026 ↗</small></a>)}</div> : null}
        {m.knowledgeSources?.length ? <div className="r24-results"><b>Norme e procedure del settore</b>{m.knowledgeSources.map(ref=><a key={ref.id} href={ref.url} target="_blank" rel="noopener noreferrer"><strong>{ref.title}</strong><span>{ref.basis} · {ref.authority}</span><span>{ref.applies}</span><small>Limite di applicazione: {ref.limitation}</small></a>)}</div> : null}
        {m.knowledgeDirectories?.length ? <div className="r24-results"><b>Registri e canali ufficiali</b>{m.knowledgeDirectories.map(ref=><a key={ref.id} href={ref.url} target="_blank" rel="noopener noreferrer"><strong>{ref.title}</strong><span>{ref.basis} · {ref.authority}</span><span>{ref.applies}</span><small>Limite: {ref.limitation}</small></a>)}</div> : null}
        {m.actionPlan ? <section className="r24-action-plan"><h3>{m.actionPlan.title}</h3><p>{m.actionPlan.objective}</p><b>Passaggi da seguire</b><ol>{m.actionPlan.steps.map((step,n)=><li key={n}>{step}</li>)}</ol><b>Documenti da preparare</b><ul>{m.actionPlan.evidence.map((item,n)=><li key={n}>{item}</li>)}</ul>{m.actionPlan.draft ? <div><b>Bozza da controllare prima dell'invio</b><textarea readOnly value={m.actionPlan.draft} aria-label="Bozza di reclamo"/><button type="button" onClick={()=>void navigator.clipboard?.writeText(m.actionPlan!.draft||"")}>Copia la bozza</button></div>:null}<p><b>Azioni consentite in questa schermata</b></p><ul>{m.actionPlan.allowedActions.map((item,n)=><li key={"allow"+n}>{item}</li>)}</ul><p><b>Operazioni che richiedono conferma sul sito esterno</b></p><ul>{m.actionPlan.blockedActions.map((item,n)=><li key={"block"+n}>{item}</li>)}</ul><p>{m.actionPlan.consentText}</p><small>Non vengono inviati messaggi, effettuati pagamenti o confermate prenotazioni da questa schermata.</small></section> : null}
        {m.note ? <p className="r24-search-note">{m.note}</p> : null}
        {m.limitation ? <small className="r24-limitation">{m.limitation}</small> : null}
        {m.checkedAt ? <small className="r24-checked">Ricerca eseguita: {new Date(m.checkedAt).toLocaleString("it-IT")}</small> : null}
      </article>)}
      {loading ? <div className="r24-typing"><i/><i/><i/> Sto verificando fonti e procedure…</div> : null}
    </div>
    <div className="r24-suggestions">{suggestions.map(s => <button key={s} onClick={() => void send(s)} disabled={loading}>{s}</button>)}</div>
    <form className="r24-chat-form" onSubmit={submit}><input value={input} onChange={e => setInput(e.target.value)} placeholder="Es. Trova un appuntamento in una struttura a Bologna…" maxLength={700} aria-label="Scrivi la tua richiesta"/><button className="r24-primary" disabled={loading || input.trim().length < 3}>Invia richiesta →</button></form>
    <p className="r24-chat-foot">I calcoli standard vengono eseguiti sul tuo dispositivo senza chiamare l'AI. Le domande complesse possono usare Workers AI; ricerche e disponibilità dipendono dai servizi esterni. Non accede ad agende private. Può preparare bozze e aprire canali ufficiali; le prenotazioni automatiche sono abilitate solo per connettori autorizzati. Non invia reclami, accetta preventivi o paga senza una conferma finale nel sito del fornitore.</p>
  </section>;
}
