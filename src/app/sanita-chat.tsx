"use client";

import { useEffect, useRef, useState } from "react";
import { medoraSupabase } from "@/lib/medora-client";

type ChatSection = "documents" | "practices" | "translate" | "agenda" | "account";
type Message = { id: number; role: "user" | "assistant" | "notice"; text: string };

const MAX_TURNS = 10;
const MAX_MESSAGE_CHARS = 4_000;

const suggestions = [
  "Riassumi questo testo per me",
  "Scrivi una lettera per un collega",
  "Cosa devo controllare in una pratica?",
  "Spiegami come funziona Sanità360",
];

function transcript(messages: Message[]) {
  return messages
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
        body: JSON.stringify({ task: "assistant_chat", organizationId, content: transcript(history) }),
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
          {started && <button type="button" onClick={() => { setMessages([]); setInput(""); }}>Nuova conversazione</button>}
        </span>
      </div>

      <div className="cl-thread" role="log" aria-live="polite">
        {!started && (
          <div className="cl-empty">
            <h1>Come posso aiutarti oggi?</h1>
            <p>Scrivimi cosa ti serve, come faresti con una persona. Oppure scegli uno strumento.</p>
            <ol className="cl-steps cl-steps-compact" aria-label="Come funziona">
              <li><span>1</span><div><b>Accedi</b><p>Da “Il mio studio”, scegli il tuo studio.</p></div></li>
              <li><span>2</span><div><b>Scrivi o scegli</b><p>Una domanda, un testo da riordinare o uno strumento.</p></div></li>
              <li><span>3</span><div><b>Leggi la bozza</b><p>L’assistente prepara, non decide al posto tuo.</p></div></li>
              <li><span>4</span><div><b>Controlla e approva</b><p>Niente arriva al paziente senza il tuo OK.</p></div></li>
            </ol>
            <div className="cl-cards">
              <button type="button" className="cl-card" style={{ "--c": "#3b82f6" } as React.CSSProperties} onClick={() => onOpen("documents")}><h3>Documenti AI</h3><span>Relazioni, riepiloghi e lettere</span></button>
              <button type="button" className="cl-card" style={{ "--c": "#22c58b" } as React.CSSProperties} onClick={() => onOpen("practices")}><h3>Controllo pratiche</h3><span>Cosa manca nelle pratiche</span></button>
              <button type="button" className="cl-card" style={{ "--c": "#9b6bff" } as React.CSSProperties} onClick={() => onOpen("translate")}><h3>Traduttore sanitario</h3><span>Istruzioni in 30 lingue</span></button>
              <button type="button" className="cl-card" style={{ "--c": "#ff9a3d" } as React.CSSProperties} onClick={() => onOpen("agenda")}><h3>Agenda</h3><span>I tuoi appuntamenti</span></button>
            </div>
            <div className="cl-chips">{suggestions.map((item) => <button key={item} type="button" onClick={() => send(item)}>{item}</button>)}</div>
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

      <form className="cl-composer" onSubmit={(event) => { event.preventDefault(); void send(input); }}>
        <label htmlFor="cl-input" className="cl-sr">Scrivi il tuo messaggio</label>
        <textarea id="cl-input" rows={1} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(input); } }} placeholder="Scrivi un messaggio…" maxLength={MAX_MESSAGE_CHARS} autoComplete="off" />
        <button type="submit" disabled={busy || !input.trim()}>Invia</button>
      </form>
      <p className="cl-foot">Sanità360 può sbagliare e non è ancora pronta per dati sanitari reali: usa solo testi inventati. <a href="/privacy">Privacy e sicurezza</a></p>
    </div>
  );
}
