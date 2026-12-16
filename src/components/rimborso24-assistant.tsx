"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { readJsonResponse } from "../lib/read-json-response";

type SearchResult={title:string;url:string;snippet:string;official?:boolean;accessLabel?:string};
type ActionPlan={title:string;objective:string;steps:string[];evidence:string[];allowedActions:string[];blockedActions:string[];consentText:string;draft:string|null;requiresUserConfirmation:boolean};
type Ref={id:string;title:string;authority:string;legalBasis?:string;basis?:string;url:string;principle?:string;caveat?:string;applies?:string;limitation?:string};
type Message={role:"user"|"assistant";text:string;results?:SearchResult[];actionPlan?:ActionPlan;legalReferences?:Ref[];knowledgeSources?:Ref[];knowledgeDirectories?:Ref[];note?:string;limitation?:string};
const starters=["Controlla questa bolletta","Voglio recuperare un rimborso","Aiutami con una pratica burocratica"];

export default function Rimborso24Assistant(){
 const [messages,setMessages]=useState<Message[]>([{role:"assistant",text:"Ciao! Sono l’assistente AI di Portale Italia. Posso aiutarti a orientarti, trovare fonti e preparare i prossimi passaggi. Le risposte automatiche possono contenere errori: verifica sempre le fonti ufficiali prima di agire."}]);
 const [input,setInput]=useState("");const [loading,setLoading]=useState(false);const chatRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{const el=chatRef.current;if(el)el.scrollTop=el.scrollHeight;},[messages,loading]);
 useEffect(()=>{const handler=(event:Event)=>{const prompt=(event as CustomEvent<string>).detail;if(typeof prompt==="string"){setInput(prompt);document.getElementById("assistente")?.scrollIntoView({behavior:"smooth"});}};window.addEventListener("portale-prompt",handler);return()=>window.removeEventListener("portale-prompt",handler);},[]);
 async function send(text:string){const value=text.trim();if(!value||loading)return;setMessages(old=>[...old,{role:"user",text:value}]);setInput("");setLoading(true);try{const response=await fetch("/api/assist",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:value}),signal:AbortSignal.timeout(30000)});const data=await readJsonResponse(response);if(!response.ok)throw new Error(data.error||"La richiesta non è riuscita.");setMessages(old=>[...old,{role:"assistant",text:data.answer||"Ho analizzato la richiesta.",results:data.results||[],actionPlan:data.actionPlan||undefined,legalReferences:data.legalReferences||[],knowledgeSources:data.serviceKnowledge?.sources||[],knowledgeDirectories:data.serviceKnowledge?.directories||[],note:data.searchNote,limitation:data.limitations}]);}catch(error){setMessages(old=>[...old,{role:"assistant",text:error instanceof Error&&error.name==="TimeoutError"?"La richiesta sta impiegando troppo tempo. Riprova.":error instanceof Error?error.message:"Errore temporaneo. Riprova."}]);}finally{setLoading(false);}}
 function submit(e:FormEvent){e.preventDefault();void send(input);}
 return <div className="pi-bot">
  <div className="pi-bot-head"><div className="pi-bot-avatar"><span className="pi-bot-antenna"/><i/><i/><b/></div><div><strong>Assistente AI · Portale Italia</strong><small><i/> Risposte automatiche da verificare</small></div><span className="pi-bot-secure">NO INVII AUTOMATICI</span></div>
  <div className="pi-bot-chat" ref={chatRef} aria-live="polite">
   {messages.map((m,i)=><article key={i} className={"pi-bot-message "+m.role}><span className="pi-bot-speaker">{m.role==="user"?"TU":"PORTALE ITALIA"}</span><p>{m.text}</p>
    {m.results?.length?<div className="pi-bot-links"><b>Fonti e servizi individuati</b>{m.results.map((r,n)=><a key={r.url+n} href={r.url} target="_blank" rel="noopener noreferrer"><strong>{r.title}</strong><span>{r.snippet}</span><small>{r.official?"Fonte ufficiale":new URL(r.url).hostname} ↗</small></a>)}</div>:null}
    {m.legalReferences?.length?<div className="pi-bot-links"><b>Norme e riferimenti</b>{m.legalReferences.map(r=><a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer"><strong>{r.title}</strong><span>{r.legalBasis} · {r.authority}</span><small>Apri la fonte ufficiale ↗</small></a>)}</div>:null}
    {m.knowledgeSources?.length?<div className="pi-bot-links"><b>Fonti del settore</b>{m.knowledgeSources.map(r=><a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer"><strong>{r.title}</strong><span>{r.basis} · {r.authority}</span><small>{r.limitation}</small></a>)}</div>:null}
    {m.knowledgeDirectories?.length?<div className="pi-bot-links"><b>Registri e canali ufficiali</b>{m.knowledgeDirectories.map(r=><a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer"><strong>{r.title}</strong><span>{r.applies}</span><small>{r.limitation}</small></a>)}</div>:null}
    {m.actionPlan?<section className="pi-bot-plan"><h3>{m.actionPlan.title}</h3><p>{m.actionPlan.objective}</p><b>Passaggi</b><ol>{m.actionPlan.steps.map((s,n)=><li key={n}><span>{s}</span><button type="button" className="pi-bot-agenda-add" onClick={()=>window.dispatchEvent(new CustomEvent("portale-agenda-add",{detail:s}))}>Metti in agenda</button></li>)}</ol>{m.actionPlan.evidence.length?<><b>Documenti utili</b><ul>{m.actionPlan.evidence.map((s,n)=><li key={n}>{s}</li>)}</ul></>:null}{m.actionPlan.draft?<div className="pi-bot-draft"><b>Bozza da verificare</b><textarea readOnly value={m.actionPlan.draft}/><button type="button" onClick={()=>void navigator.clipboard?.writeText(m.actionPlan!.draft||"")}>Copia bozza</button></div>:null}<small>{m.actionPlan.consentText}</small></section>:null}
    {m.note?<small className="pi-bot-note">{m.note}</small>:null}{m.limitation?<small className="pi-bot-note">{m.limitation}</small>:null}
   </article>)}
   {loading?<div className="pi-bot-thinking"><span/><span/><span/> Sto lavorando alla tua richiesta…</div>:null}
  </div>
  <div className="pi-bot-starters">{starters.map(s=><button type="button" key={s} onClick={()=>void send(s)} disabled={loading}>{s}</button>)}</div>
  <form className="pi-bot-form" onSubmit={submit}><textarea value={input} onChange={e=>setInput(e.target.value)} placeholder="Scrivi qui cosa ti serve…" rows={2} maxLength={700} aria-label="La tua richiesta"/><button type="submit" disabled={loading||input.trim().length<3} aria-label="Invia richiesta">↑</button></form>
  <p className="pi-bot-disclaimer">Stai interagendo con un sistema di intelligenza artificiale. Non inserire password, codici SPID/CIE o dati personali delicati. L’assistente prepara analisi e documenti; invii, pagamenti e prenotazioni vengono eseguiti solo quando esiste un collegamento autorizzato e con le conferme necessarie.</p>
 </div>;
}
