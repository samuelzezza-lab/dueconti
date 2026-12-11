"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { localDateISO } from "@/lib/local-date";

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://cetoufgylarhsvjbmbxb.supabase.co";
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_ZB8wJti6f9vNVNjd_j4YHg_mXt6fypP";
const STORAGE_KEY = "samuel-home-access-v1";

type Member = { name: string };
type Task = { id: string; title: string; assigned_to: string; due_date: string; completed: boolean; completed_by: string | null };
type EventItem = { id: string; title: string; event_date: string; event_time: string | null; created_by: string };
type HomeData = { home: { id: string; code: string; name: string }; members: Member[]; tasks: Task[]; events: EventItem[] };
type Access = { code: string; password: string; member: string; name: string };

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const response = await fetch(SB_URL + "/functions/v1/samuel-home-access", {
    method: "POST",
    headers: { apikey: SB_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ rpc: name, args }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Operazione non riuscita.");
  return body.data as T;
}
const today = () => localDateISO();
const formatDate = (value: string) => new Date(value + "T12:00:00").toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" });

export default function HomeOrganizer({ active = true }: { active?: boolean } = {}) {
  const [access, setAccess] = useState<Access | null>(null);
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<HomeData | null>(null);
  const [tab, setTab] = useState<"tasks" | "calendar">("tasks");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState<"create" | "join">("create");
  const [homeName, setHomeName] = useState("");
  const [memberName, setMemberName] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [dueDate, setDueDate] = useState(today());
  const [rotateWeek, setRotateWeek] = useState(false);
  const [rotationDays, setRotationDays] = useState("7");
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState(today());
  const [eventTime, setEventTime] = useState("");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  const refresh = useCallback(async (current: Access) => {
    const result = await rpc<HomeData>("samuel_home_data", { p_code: current.code, p_password: current.password });
    setData(result);
    setAssignee(old => old || result.members[0]?.name || "");
  }, []);

  useEffect(() => {
    let active = true;
    const restore = async () => {
      try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        if (raw) {
          const saved = JSON.parse(raw) as Access;
          if (active) setAccess(saved);
          await refresh(saved);
        }
      } catch {
        sessionStorage.removeItem(STORAGE_KEY);
        if (active) {
          setAccess(null);
          setData(null);
        }
      } finally {
        if (active) setReady(true);
      }
    };
    void restore();
    return () => { active = false; };
  }, [refresh]);

  useEffect(() => {
    if (!active || !access) return;
    let cancelled = false;
    let inFlight = false;
    let timer: ReturnType<typeof window.setTimeout> | undefined;
    const poll = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      try { await refresh(access); } catch { /* Mantieni visibili i dati già caricati se la rete è temporaneamente assente. */ }
      finally {
        inFlight = false;
        if (!cancelled && document.visibilityState === "visible") timer = window.setTimeout(poll, 30000);
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible" && !cancelled) {
        if (timer) window.clearTimeout(timer);
        void poll();
      } else if (timer) {
        window.clearTimeout(timer);
        timer = undefined;
      }
    };
    timer = window.setTimeout(poll, 30000);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [active, access, refresh]);

  const openHome = async (event: React.FormEvent) => {
    event.preventDefault(); if (busy) return; setBusy(true); setError(""); setNotice("");
    try {
      let result: { code: string; password?: string; member: string; name: string };
      if (mode === "create") {
        result = await rpc("samuel_home_create", { p_name: homeName, p_password: password, p_owner: memberName });
      } else {
        result = await rpc("samuel_home_join", { p_code: code, p_password: password, p_member: memberName });
      }
      const next = { code: result.code, password, member: result.member, name: result.name };
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next)); setAccess(next); await refresh(next);
      setNotice(mode === "create" ? "Casa creata. Condividi codice e password con le altre persone." : "Sei entrato nella casa condivisa.");
    } catch (e) { setError(e instanceof Error ? e.message : "Non riesco ad aprire la casa."); }
    finally { setBusy(false); }
  };

  const addTask = async (event: React.FormEvent) => {
    event.preventDefault(); if (busy || !access) return;
    setBusy(true); setError("");
    try {
      if (rotateWeek) {
        const days = Math.min(365, Math.max(1, Math.floor(Number(rotationDays) || 0)));
        if (!days) throw new Error("Indica per quanti giorni vuoi programmare i turni.");
        await rpc("samuel_home_add_rotation", {
          p_code: access.code,
          p_password: access.password,
          p_title: taskTitle,
          p_assignee: assignee,
          p_start: dueDate,
          p_days: days,
        });
        setNotice(`Turni creati per ${days} giorni, con rotazione tra i membri.`);
      } else {
        await rpc("samuel_home_add_task", { p_code: access.code, p_password: access.password, p_title: taskTitle, p_assignee: assignee, p_due: dueDate });
        setNotice("Attività aggiunta.");
      }
      setTaskTitle(""); setRotateWeek(false); await refresh(access);
    } catch (e) { setError(e instanceof Error ? e.message : "Non riesco ad aggiungere l'attività."); }
    finally { setBusy(false); }
  };

  const toggleTask = async (task: Task) => {
    if (busy || !access) return; setBusy(true); setError("");
    try {
      await rpc("samuel_home_toggle_task", { p_code: access.code, p_password: access.password, p_task: task.id, p_member: access.member });
      await refresh(access);
    } catch (e) { setError(e instanceof Error ? e.message : "Non riesco ad aggiornare l'attività."); }
    finally { setBusy(false); }
  };

  const addEvent = async (event: React.FormEvent) => {
    event.preventDefault(); if (busy || !access) return; setBusy(true); setError("");
    try {
      await rpc("samuel_home_add_event", { p_code: access.code, p_password: access.password, p_title: eventTitle, p_date: eventDate, p_time: eventTime || null, p_member: access.member });
      setEventTitle(""); setEventTime(""); await refresh(access); setNotice("Impegno aggiunto al calendario.");
    } catch (e) { setError(e instanceof Error ? e.message : "Non riesco ad aggiungere l'impegno."); }
    finally { setBusy(false); }
  };

  const upcoming = useMemo(() => (data?.tasks || []).filter(t => !t.completed).sort((a,b) => a.due_date.localeCompare(b.due_date)), [data]);
  const done = useMemo(() => (data?.tasks || []).filter(t => t.completed), [data]);
  const leave = () => { if (busy) return; sessionStorage.removeItem(STORAGE_KEY); setAccess(null); setData(null); setNotice(""); setError(""); };

  if (!ready) return <section className="organizer-shell"><p>Caricamento casa condivisa…</p></section>;

  if (!access || !data) return <section className="organizer-shell">
    <div className="organizer-intro"><span className="organizer-eyebrow">SAMUEL / CASA ORGANIZZATA</span><h1>La casa funziona meglio<br/><em>quando si collabora.</em></h1><p>Crea uno spazio per chi vive insieme. Basta un codice e una password comune: niente account personali.</p></div>
    <div className="organizer-access-card">
      <div className="organizer-tabs"><button className={mode === "create" ? "selected" : ""} onClick={() => setMode("create")}>Crea una casa</button><button className={mode === "join" ? "selected" : ""} onClick={() => setMode("join")}>Entra con un codice</button></div>
      <form onSubmit={openHome} className="organizer-form">
        {mode === "create" ? <label>Nome della casa<input value={homeName} onChange={e => setHomeName(e.target.value)} placeholder="Es. Casa in via Roma" minLength={2} required/></label> : <label>Codice casa<input value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="Codice di 16 caratteri" maxLength={16} inputMode="text" autoCapitalize="characters" required/></label>}
        <label>Il tuo nome<input value={memberName} onChange={e => setMemberName(e.target.value)} placeholder="Come ti chiami?" minLength={2} required/></label>
        <label>Password comune<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Almeno 8 caratteri (meglio 12)" minLength={8} required autoComplete="current-password"/></label>
        <button className="organizer-primary" disabled={busy}>{busy ? "Attendi…" : mode === "create" ? "Crea lo spazio condiviso" : "Entra nella casa"} <span>↗</span></button>
      </form>
      {error && <p className="organizer-error">{error}</p>}
      <p className="organizer-footnote">La password viene verificata sul server e non viene salvata in chiaro nel database. Condividi codice e password solo con le persone della tua casa.</p>
    </div>
  </section>;

  return <section className="organizer-shell">
    <div className="organizer-dashboard-head"><div><span className="organizer-eyebrow">SPAZIO CONDIVISO / CASA</span><h1>{data.home.name}</h1><p>Una casa organizzata è una casa in cui tutti sanno cosa fare.</p></div><button className="organizer-outline" onClick={leave} disabled={busy}>Esci dalla casa</button></div>
    <div className="organizer-house-meta"><span>CODICE CASA <b>{data.home.code}</b></span><span>PERSONE <b>{data.members.length}</b></span><button onClick={() => { void navigator.clipboard?.writeText("Codice casa: " + data.home.code); setNotice("Codice copiato. Ricorda di condividere anche la password."); }}>Copia codice</button></div>
    <div className="organizer-tabs organizer-dashboard-tabs"><button className={tab === "tasks" ? "selected" : ""} onClick={() => setTab("tasks")}>Turni e attività</button><button className={tab === "calendar" ? "selected" : ""} onClick={() => setTab("calendar")}>Calendario</button></div>
    {notice && <p className="organizer-notice">{notice}</p>}{error && <p className="organizer-error">{error}</p>}
    {tab === "tasks" ? <div className="organizer-columns">
      <div className="organizer-main-column">
        <div className="organizer-panel"><div className="organizer-panel-heading"><div><span>DA FARE</span><h2>Le attività in programma</h2></div><b>{upcoming.length}</b></div>
          {upcoming.length ? <div className="organizer-task-list">{upcoming.map(task => <article className="organizer-task" key={task.id}><button className="organizer-check" disabled={busy} onClick={() => void toggleTask(task)} aria-label="Segna attività come completata">✓</button><div><b>{task.title}</b><span>{task.assigned_to} · {formatDate(task.due_date)}</span></div><small>DA FARE</small></article>)}</div> : <div className="organizer-empty">Nessuna attività in sospeso. Aggiungi il primo turno qui accanto.</div>}
        </div>
        <div className="organizer-panel"><div className="organizer-panel-heading"><div><span>COMPLETATE</span><h2>Quello che è già stato fatto</h2></div><b>{done.length}</b></div>
          {done.length ? <div className="organizer-task-list">{done.map(task => <article className="organizer-task completed" key={task.id}><button className="organizer-check" disabled={busy} onClick={() => void toggleTask(task)} aria-label="Riapri attività">✓</button><div><b>{task.title}</b><span>{task.assigned_to} · completata da {task.completed_by || "un membro"}</span></div><small>FATTO</small></article>)}</div> : <div className="organizer-empty">Le attività completate appariranno qui.</div>}
        </div>
      </div>
      <aside className="organizer-panel organizer-add-panel"><span>NUOVO TURNO</span><h2>Chi fa cosa?</h2><form className="organizer-form" onSubmit={addTask}><label>Attività<input value={taskTitle} onChange={e => setTaskTitle(e.target.value)} placeholder="Es. Buttare i rifiuti" required minLength={2}/></label><label>Assegnata a<select value={assignee} onChange={e => setAssignee(e.target.value)} required>{data.members.map(m => <option key={m.name} value={m.name}>{m.name}</option>)}</select></label><label>Giorno di partenza<input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} required/></label><label className="organizer-rotation"><input type="checkbox" checked={rotateWeek} onChange={e => setRotateWeek(e.target.checked)}/><span><b>Attiva la rotazione automatica</b><small>I turni passano da una persona all'altra, seguendo l'ordine dei membri.</small></span></label>{rotateWeek && <label>Per quanti giorni programmare i turni?<input type="number" min="1" max="365" step="1" value={rotationDays} onChange={e => setRotationDays(e.target.value)} required/><small>Puoi scegliere da 1 a 365 giorni: non sei vincolato a una settimana.</small></label>}<button className="organizer-primary" disabled={busy}>Aggiungi attività <span>+</span></button></form>
        <div className="organizer-members"><b>Chi vive qui</b>{data.members.map(m => <span key={m.name}><i>{m.name.slice(0,1).toUpperCase()}</i>{m.name}</span>)}</div>
      </aside>
    </div> : <div className="organizer-columns">
      <div className="organizer-panel"><div className="organizer-panel-heading"><div><span>AGENDA CONDIVISA</span><h2>Impegni della casa</h2></div><b>{data.events.length}</b></div>
        {data.events.length ? <div className="organizer-event-list">{data.events.map(item => <article key={item.id}><time>{formatDate(item.event_date)}{item.event_time ? " · " + item.event_time.slice(0,5) : ""}</time><b>{item.title}</b><span>Aggiunto da {item.created_by}</span></article>)}</div> : <div className="organizer-empty">Il calendario è vuoto. Inserisci il primo impegno.</div>}
      </div>
      <aside className="organizer-panel organizer-add-panel"><span>NUOVO IMPEGNO</span><h2>Aggiungi al calendario</h2><form className="organizer-form" onSubmit={addEvent}><label>Che cosa succede?<input value={eventTitle} onChange={e => setEventTitle(e.target.value)} placeholder="Es. Pulizie generali" required minLength={2}/></label><label>Data<input type="date" value={eventDate} onChange={e => setEventDate(e.target.value)} required/></label><label>Orario<input type="time" value={eventTime} onChange={e => setEventTime(e.target.value)}/></label><button className="organizer-primary" disabled={busy}>Salva impegno <span>+</span></button></form></aside>
    </div>}
    <p className="organizer-footnote">Gli aggiornamenti si sincronizzano tra i dispositivi ogni pochi secondi. Tutti i membri che conoscono codice e password vedono le stesse attività e gli stessi impegni.</p>
  </section>;
}
