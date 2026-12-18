"use client";

import { useEffect, useRef, useState } from "react";
import { medoraSupabase } from "@/lib/medora-client";

type ChatSection = "documents" | "practices" | "translate" | "agenda" | "account";
type Message = { id: number; role: "user" | "assistant" | "notice"; text: string };

const MAX_TURNS = 10;
const MAX_MESSAGE_CHARS = 4_000;

type Mode = { id: "documents" | "practices" | "translate" | "agenda"; label: string; hint: string; color: string; placeholder: string; examples: string[] };
const modes: Mode[] = [
  { id: "documents", label: "Documenti AI", hint: "Relazioni, riepiloghi e lettere", color: "#3b82f6", placeholder: "Incolla qui il testo…", examples: ["Riassumi questo testo in 10 punti", "Scrivi una lettera per un collega", "Prepara un foglio semplice per il paziente"] },
  { id: "practices", label: "Controllo pratiche", hint: "Cosa manca nelle pratiche", color: "#22c58b", placeholder: "Incolla qui la pratica…", examples: ["Cosa manca in questa pratica?", "Controlla firme e date", "Controlla la documentazione per il rimborso"] },
  { id: "translate", label: "Traduttore sanitario", hint: "Istruzioni in 30 lingue", color: "#9b6bff", placeholder: "Lingua e testo da tradurre…", examples: ["Traduci in inglese le istruzioni che incollo", "Traduci in arabo il foglio per il paziente"] },
  { id: "agenda", label: "Agenda", hint: "Messaggi per gli appuntamenti", color: "#ff9a3d", placeholder: "Data, ora e destinatario…", examples: ["Scrivi un promemoria per un appuntamento", "Scrivi un messaggio per spostare un appuntamento"] },
];

function transcript(messages: Message[], mode: Mode) {
  return "MODALITÀ: " + mode.label + "\n\n" + messages
    .filter((message) => message.role !== "notice")
    .slice(-MAX_TURNS)
    .map((message) => (message.role === "user" ? "Utente: " : "Assistente: ") + message.text.slice(0, MAX_MESSAGE_CHARS))
    .join("\n\n");
}

export default function SanitaChat({ organizationId, onOpen }: { organizationId: string | null; onOpen: (section: ChatSection) => void }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [big, setBig] = useState(false);
  const [modeId, setModeId] = useState<Mode["id"] | null>(null);
  const mode = modes.find((item) => item.id === modeId) ?? null;
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  const started = messages.length > 0;

  useEffect(() => {
    if (messages.length === 0) return;
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages, busy]);

  function add(role: Message["role"], text: string) {
    const id = nextId.current++;
    setMessages((current) => [...current, { id, role, text }]);
  }

  async function send(raw: string) {
    const text = raw.trim();
    if (!text || busy) return;
    if (text.length > MAX_MESSAGE_CHARS) {
      add("notice", "Il messaggio è troppo lungo. Incolla meno testo alla volta.");
      return;
    }
    if (!mode) {
      add("notice", "Prima scegli una delle 4 modalità qui sopra: Documenti AI, Controllo pratiche, Traduttore sanitario o Agenda.");
      return;
    }
    setInput("");
    const history = [...messages, { id: 0, role: "user" as const, text }];
    add("user", text);
    setBusy(true);
    try {
      const { data } = await medoraSupabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        add("notice", "Per parlare con l’assistente devi prima accedere. Premi “Il mio studio” e inserisci email e password.");
        return;
      }
      if (!organizationId) {
        add("notice", "Prima scegli il tuo studio. Premi “Il mio studio” e seleziona lo studio, poi torna qui.");
        return;
      }
      const response = await fetch("/api/medora/ai", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer " + token },
        body: JSON.stringify({ task: "assistant_chat", organizationId, content: transcript(history, mode) }),
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as { text?: string; error?: string } | null;
      if (response.ok && payload?.text) {
        add("assistant", payload.text);
      } else if (response.status === 401) {
        add("notice", "La sessione è scaduta. Accedi di nuovo da “Il mio studio”.");
      } else if (response.status === 403) {
        add("notice", "Non hai il permesso di usare l’assistente in questo studio.");
      } else if (response.status === 429) {
        add("notice", payload?.error ?? "Hai fatto molte richieste. Riprova tra un po’.");
      } else if (response.status === 503 && payload?.error === "ai_not_configured") {
        add("notice", "L’assistente AI non è ancora collegato a questo ambiente. Gli strumenti qui sotto funzionano allo stesso modo quando sarà attivo.");
      } else {
        add("notice", "Non sono riuscito a rispondere. Riprova tra qualche istante.");
      }
    } catch {
      add("notice", "Non riesco a raggiungere il servizio. Controlla la connessione e riprova.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={"cl-chat" + (big ? " cl-big" : "")}>
      <div className="cl-chat-bar">
        <b>Assistente Sanità360</b>
        <span>
          <button type="button" onClick={() => setBig((value) => !value)} aria-pressed={big}>{big ? "Testo normale" : "Testo più grande"}</button>
          {(started || mode) && <button type="button" onClick={() => { setMessages([]); setInput(""); setModeId(null); }}>Nuova conversazione</button>}
        </span>
      </div>

      <div className="cl-thread" role="log" aria-live="polite">
        {!started && (
          <div className="cl-empty">
            <h1>{mode ? mode.label : "Cosa vuoi fare oggi?"}</h1>
            <p>{mode ? "Scrivi qui sotto o tocca un esempio. L’assistente lavora solo in questa modalità." : "Scegli una delle 4 modalità. L’assistente aiuta solo in queste."}</p>
            {!mode && <ol className="cl-steps cl-steps-compact" aria-label="Come funziona">
              <li><span>1</span><div><b>Accedi</b><p>Da “Il mio studio”, scegli il tuo studio.</p></div></li>
              <li><span>2</span><div><b>Scegli una modalità</b><p>Una delle 4 qui sotto.</p></div></li>
              <li><span>3</span><div><b>Scrivi o incolla il testo</b><p>L’assistente prepara una bozza, non decide al posto tuo.</p></div></li>
              <li><span>4</span><div><b>Controlla e approva</b><p>Niente arriva al paziente senza il tuo OK.</p></div></li>
            </ol>}
            {mode && <div className="cl-chips">{mode.examples.map((item) => <button key={item} type="button" onClick={() => setInput(item + ": ")}>{item}</button>)}</div>}
            {mode && <button type="button" className="cl-open" onClick={() => onOpen(mode.id)}>Apri lo strumento completo: {mode.label}</button>}
          </div>
        )}
        {messages.map((message) => (
          <div key={message.id} className={"cl-msg cl-" + message.role}>
            {message.role === "assistant" && <span className="cl-av" aria-hidden="true">✚</span>}
            <div className="cl-bub">
              {message.role === "assistant" && <small>Bozza da controllare: la decisione resta a te.</small>}
              <p>{message.text}</p>
              {message.role === "notice" && (message.text.includes("Il mio studio") || message.text.includes("Accedi")) && <button type="button" onClick={() => onOpen("account")}>Vai a “Il mio studio”</button>}
            </div>
          </div>
        ))}
        {busy && <div className="cl-msg cl-assistant"><span className="cl-av" aria-hidden="true">✚</span><div className="cl-bub"><p>Sto scrivendo…</p></div></div>}
        <div ref={endRef} />
      </div>

      <div className="cl-modes" role="group" aria-label="Scegli la modalità">
        {modes.map((item) => <button key={item.id} type="button" aria-pressed={modeId === item.id} className={"cl-mode" + (modeId === item.id ? " on" : "")} style={{ "--c": item.color } as React.CSSProperties} onClick={() => { if (modeId !== item.id) { setMessages([]); setInput(""); } setModeId(item.id); }}><b>{item.label}</b><small>{item.hint}</small></button>)}
      </div>

      <form className="cl-composer" onSubmit={(event) => { event.preventDefault(); void send(input); }}>
        <label htmlFor="cl-input" className="cl-sr">Scrivi il tuo messaggio</label>
        <textarea id="cl-input" rows={1} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(input); } }} placeholder={mode ? mode.placeholder : "Prima scegli una modalità…"} maxLength={MAX_MESSAGE_CHARS} autoComplete="off" />
        <button type="submit" disabled={busy || !input.trim()}>Invia</button>
      </form>
      <p className="cl-foot">Sanità360 può sbagliare e non è ancora pronta per dati sanitari reali: usa solo testi inventati. <a href="/privacy">Privacy e sicurezza</a></p>
    </div>
  );
}
