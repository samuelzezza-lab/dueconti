"use client";

import { useEffect, useMemo, useState } from "react";

type Decision = "ALLOW" | "REQUIRE_APPROVAL" | "BLOCK";
type Tab = "overview" | "simulator" | "policies" | "approvals" | "activity" | "integration";
type Rule = { id: string; label: string; match: string; decision: Decision; enabled: boolean };
type EventItem = { id: string; tool: string; agent: string; decision: Decision; time: string; reason: string };
type Approval = { id: string; tool: string; agent: string; created: string; status: "PENDING" | "APPROVED" | "REJECTED" };

const starterRules: Rule[] = [
  { id: "p1", label: "Eliminazione o cancellazione", match: "delete", decision: "BLOCK", enabled: true },
  { id: "p2", label: "Invio di comunicazioni", match: "send_email", decision: "REQUIRE_APPROVAL", enabled: true },
  { id: "p3", label: "Lettura di dati", match: "read", decision: "ALLOW", enabled: true },
  { id: "p4", label: "Modifica CRM", match: "update_crm", decision: "REQUIRE_APPROVAL", enabled: true },
];
const starterEvents: EventItem[] = [
  { id: "e1", tool: "crm.contacts.read", agent: "support-agent", decision: "ALLOW", time: "10:42:18", reason: "Lettura consentita dalla policy p3." },
  { id: "e2", tool: "email.send_email", agent: "sales-agent", decision: "REQUIRE_APPROVAL", time: "10:41:52", reason: "Invio in attesa di approvazione umana." },
  { id: "e3", tool: "database.delete", agent: "ops-agent", decision: "BLOCK", time: "10:39:06", reason: "Operazione di cancellazione non consentita." },
];
const starterApprovals: Approval[] = [
  { id: "a1", tool: "email.send_email", agent: "sales-agent", created: "10:41:52", status: "PENDING" },
  { id: "a2", tool: "crm.update_crm", agent: "support-agent", created: "10:37:10", status: "PENDING" },
];

const decisionLabel: Record<Decision, string> = { ALLOW: "CONSENTITO", REQUIRE_APPROVAL: "DA APPROVARE", BLOCK: "BLOCCATO" };
const decisionClass: Record<Decision, string> = { ALLOW: "tag-allow", REQUIRE_APPROVAL: "tag-review", BLOCK: "tag-block" };
const tabs: { id: Tab; label: string }[] = [
  { id: "overview", label: "Panoramica" }, { id: "simulator", label: "Simulatore" }, { id: "policies", label: "Policy" },
  { id: "approvals", label: "Approvazioni" }, { id: "activity", label: "Registro" }, { id: "integration", label: "Integrazione" },
];

export default function ConsolePage() {
  const [tab, setTab] = useState<Tab>("overview");
  const [rules, setRules] = useState<Rule[]>(starterRules);
  const [events, setEvents] = useState<EventItem[]>(starterEvents);
  const [approvals, setApprovals] = useState<Approval[]>(starterApprovals);
  const [tool, setTool] = useState("email.send_email");
  const [agent, setAgent] = useState("sales-agent");
  const [result, setResult] = useState<{ decision: Decision; reason: string } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("faro-sandbox-v1");
      if (saved) {
        const data = JSON.parse(saved);
        if (Array.isArray(data.rules)) setRules(data.rules);
        if (Array.isArray(data.events)) setEvents(data.events);
        if (Array.isArray(data.approvals)) setApprovals(data.approvals);
      }
    } catch { /* sandbox: use the example data */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem("faro-sandbox-v1", JSON.stringify({ rules, events, approvals }));
  }, [ready, rules, events, approvals]);

  const pendingCount = approvals.filter((item) => item.status === "PENDING").length;
  const counts = useMemo(() => ({
    allow: events.filter((item) => item.decision === "ALLOW").length,
    review: events.filter((item) => item.decision === "REQUIRE_APPROVAL").length,
    block: events.filter((item) => item.decision === "BLOCK").length,
  }), [events]);

  function evaluate() {
    const match = rules.find((rule) => rule.enabled && tool.toLowerCase().includes(rule.match.toLowerCase()));
    const decision: Decision = match?.decision ?? "REQUIRE_APPROVAL";
    const reason = match
      ? (decision === "ALLOW" ? "La chiamata corrisponde a una regola che consente l'azione." : decision === "BLOCK" ? "La chiamata corrisponde a una regola di blocco." : "La chiamata richiede una decisione umana prima di procedere.")
      : "Nessuna regola specifica trovata: impostazione predefinita prudenziale, approvazione richiesta.";
    const now = new Date();
    const time = now.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const id = "evt-" + now.getTime();
    setResult({ decision, reason });
    setEvents((prev) => [{ id, tool, agent, decision, time, reason }, ...prev].slice(0, 100));
    if (decision === "REQUIRE_APPROVAL") setApprovals((prev) => [{ id: "ap-" + now.getTime(), tool, agent, created: time, status: "PENDING" }, ...prev]);
  }

  function decideApproval(id: string, approved: boolean) {
    const item = approvals.find((approval) => approval.id === id);
    if (!item) return;
    setApprovals((prev) => prev.map((approval) => approval.id === id ? { ...approval, status: approved ? "APPROVED" : "REJECTED" } : approval));
    const now = new Date().toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    setEvents((prev) => [{ id: "evt-" + Date.now(), tool: item.tool, agent: item.agent, decision: (approved ? "ALLOW" : "BLOCK") as Decision, time: now, reason: approved ? "Approvata manualmente nella sandbox." : "Rifiutata manualmente nella sandbox." }, ...prev].slice(0, 100));
  }

  function reset() {
    setRules(starterRules); setEvents(starterEvents); setApprovals(starterApprovals); setResult(null);
    localStorage.removeItem("faro-sandbox-v1");
  }

  return <main className="page-shell"><div className="container">
    <div className="page-head"><div className="section-kicker">FARO CONTROL ROOM / AMBIENTE DIMOSTRATIVO</div><h1>Il controllo, in pratica.</h1><p>Modifica le regole, simula una chiamata a uno strumento e osserva cosa succede. Questa sandbox gira nel tuo browser: non è collegata ad agenti, account o sistemi esterni.</p></div>
    <div className="console-layout">
      <aside className="console-sidebar"><div className="workspace-label"><small>WORKSPACE DI ESEMPIO</small><b>Acme Studio <span style={{color:"#8290a1",fontWeight:500}}>⌄</span></b></div>
        {tabs.map((item) => <button key={item.id} className={"tab-button" + (tab === item.id ? " active" : "")} onClick={() => setTab(item.id)}>{item.label}{item.id === "approvals" && pendingCount > 0 ? <span>{pendingCount}</span> : null}</button>)}
        <div className="sandbox-note"><b>● SANDBOX LOCALE</b><br/>Dati di esempio salvati solo in questo browser. Nessuna chiamata viene inoltrata a un servizio esterno.</div>
      </aside>
      <section className="console-panel">
        {tab === "overview" && <>
          <div className="panel-title"><div><h2>Panoramica</h2><p>Riepilogo delle decisioni registrate in questa sessione.</p></div><span className="sandbox-badge">● DATI DIMOSTRATIVI</span></div>
          <div className="console-metrics"><div className="console-metric"><small>CONSENTITE</small><strong>{counts.allow}</strong><em>eventi nel registro</em></div><div className="console-metric"><small>IN APPROVAZIONE</small><strong>{pendingCount}</strong><em>richiedono una persona</em></div><div className="console-metric"><small>BLOCCATE</small><strong>{counts.block}</strong><em>eventi nel registro</em></div></div>
          <div className="console-block"><div className="console-block-head"><b>Attività recente</b><span>ULTIMI EVENTI</span></div>{events.slice(0,5).map((event) => <div className="console-table-row" key={event.id}><div className="grow"><b>{event.tool}</b><small>{event.agent} · {event.time}</small></div><span className={"status-tag " + decisionClass[event.decision]}>{decisionLabel[event.decision]}</span></div>)}</div>
          <div className="console-block"><div className="console-block-head"><b>Policy attive</b><button className="button-outline" onClick={() => setTab("policies")}>Gestisci policy →</button></div>{rules.filter((rule) => rule.enabled).map((rule) => <div className="console-table-row" key={rule.id}><div className="grow"><b>{rule.label}</b><small>Strumento contiene: {rule.match}</small></div><span className={"status-tag " + decisionClass[rule.decision]}>{decisionLabel[rule.decision]}</span></div>)}</div>
          <button className="button-small" style={{marginTop:16}} onClick={() => setTab("simulator")}>＋ Simula una nuova azione</button>
        </>}

        {tab === "simulator" && <>
          <div className="panel-title"><div><h2>Simulatore di policy</h2><p>Invia un'azione di prova al motore dimostrativo e osserva la decisione.</p></div><span className="sandbox-badge">NO SIDE EFFECTS</span></div>
          <div className="simulator-grid"><div>
            <div className="form-group"><label className="form-label" htmlFor="agent">AGENTE</label><select className="form-control" id="agent" value={agent} onChange={(e) => setAgent(e.target.value)}><option value="sales-agent">sales-agent</option><option value="support-agent">support-agent</option><option value="ops-agent">ops-agent</option><option value="custom-agent">custom-agent</option></select></div>
            <div className="form-group"><label className="form-label" htmlFor="tool">AZIONE / TOOL</label><select className="form-control" id="tool" value={tool} onChange={(e) => { setTool(e.target.value); setResult(null); }}><option value="email.send_email">email.send_email</option><option value="crm.contacts.read">crm.contacts.read</option><option value="crm.update_crm">crm.update_crm</option><option value="database.delete">database.delete</option><option value="calendar.create_event">calendar.create_event</option><option value="files.export">files.export</option></select><p className="form-hint">La regola viene cercata nel nome dello strumento. Se non esiste una corrispondenza, l'esito predefinito è richiedere approvazione.</p></div>
            <button className="button-small" onClick={evaluate}>Valuta azione <span>→</span></button>
          </div><div>
            <label className="form-label">DECISIONE DEL MOTORE</label>
            <div className={"decision-result" + (result ? (result.decision === "ALLOW" ? " allow" : result.decision === "BLOCK" ? " block" : " review") : "")}>
              <small>{result ? "ESITO DELLA VALUTAZIONE" : "IN ATTESA DI UNA SIMULAZIONE"}</small>
              <strong>{result ? decisionLabel[result.decision] : "—"}</strong>
              <p>{result ? result.reason : "Seleziona un agente e un'azione, poi avvia la valutazione."}</p>
            </div>
            <div className="form-hint" style={{marginTop:12}}>La simulazione non esegue l'azione selezionata: valuta soltanto la policy e registra l'esito nel browser.</div>
          </div></div>
        </>}

        {tab === "policies" && <>
          <div className="panel-title"><div><h2>Regole e policy</h2><p>Configura il comportamento dimostrativo per le categorie di azione.</p></div><button className="button-outline" onClick={reset}>Ripristina esempio</button></div>
          <div className="console-block"><div className="console-block-head"><b>Regole del workspace</b><span>PRIMA CORRISPONDENZA ATTIVA</span></div>
            {rules.map((rule) => <div className="rule-row" key={rule.id}><div><b>{rule.label}</b><small>Tool contiene: {rule.match}</small></div><select aria-label={"Decisione per " + rule.label} value={rule.decision} onChange={(e) => setRules((prev) => prev.map((r) => r.id === rule.id ? { ...r, decision: e.target.value as Decision } : r))}><option value="ALLOW">Consenti</option><option value="REQUIRE_APPROVAL">Chiedi</option><option value="BLOCK">Blocca</option></select><button className={"rule-toggle" + (rule.enabled ? " on" : "")} onClick={() => setRules((prev) => prev.map((r) => r.id === rule.id ? { ...r, enabled: !r.enabled } : r))}>{rule.enabled ? "ATTIVA" : "SPENTA"}</button><span style={{fontSize:9,color:"#8290a1"}}>⋮</span></div>)}
          </div>
          <p className="form-hint" style={{marginTop:14}}>Nota: la sandbox usa regole locali di esempio. Una policy di produzione dovrà essere applicata dal gateway prima dell'esecuzione dello strumento.</p>
        </>}

        {tab === "approvals" && <>
          <div className="panel-title"><div><h2>Approvazioni</h2><p>Decidi quali richieste dimostrative autorizzare o rifiutare.</p></div><span className="sandbox-badge">{pendingCount} IN ATTESA</span></div>
          {approvals.filter((item) => item.status === "PENDING").length === 0 ? <div className="empty-state">Nessuna richiesta in attesa. Le nuove richieste appariranno quando una policy richiede approvazione.</div> : approvals.filter((item) => item.status === "PENDING").map((item) => <div className="approval-card" key={item.id}><div><b>{item.tool}</b><p>{item.agent} · richiesta alle {item.created}</p></div><div className="approval-actions"><button onClick={() => decideApproval(item.id, false)}>Rifiuta</button><button onClick={() => decideApproval(item.id, true)}>Approva</button></div></div>)}
          <div className="console-block"><div className="console-block-head"><b>Decisioni precedenti</b><span>STORICO SANDBOX</span></div>{approvals.filter((item) => item.status !== "PENDING").map((item) => <div className="console-table-row" key={item.id}><div className="grow"><b>{item.tool}</b><small>{item.agent} · {item.created}</small></div><span className={"status-tag " + (item.status === "APPROVED" ? "tag-allow" : "tag-block")}>{item.status === "APPROVED" ? "APPROVATA" : "RIFIUTATA"}</span></div>)}</div>
        </>}

        {tab === "activity" && <>
          <div className="panel-title"><div><h2>Registro attività</h2><p>Timeline locale delle valutazioni e delle decisioni della sandbox.</p></div><button className="button-outline" onClick={() => { const blob = new Blob([JSON.stringify(events, null, 2)], {type:"application/json"}); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "faro-sandbox-audit.json"; a.click(); URL.revokeObjectURL(url); }}>Esporta JSON ↓</button></div>
          <div className="console-block"><div className="console-block-head"><b>Eventi registrati</b><span>{events.length} EVENTI</span></div>{events.map((event) => <div className="console-table-row" key={event.id}><div className="grow"><b>{event.tool}</b><small>{event.agent} · {event.time}<br/>{event.reason}</small></div><span className={"status-tag " + decisionClass[event.decision]}>{decisionLabel[event.decision]}</span></div>)}</div>
        </>}

        {tab === "integration" && <>
          <div className="panel-title"><div><h2>Integrazione</h2><p>Il principio architetturale: le chiamate ai tool passano dal livello di controllo.</p></div><span className="sandbox-badge">IN SVILUPPO</span></div>
          <div className="security-callout">La sandbox non genera credenziali e non è collegata a un agente esterno. L'integrazione reale richiede un gateway autenticato, identità per workspace, policy persistenti e adapter per il framework scelto.</div>
          <h3 style={{fontSize:13,margin:"24px 0 8px"}}>Flusso previsto</h3>
          <div className="code-sample">Agente AI{"\n"}  ↓ richiesta tool{"\n"}FARO Gateway{"\n"}  ↓ valuta identità + policy{"\n"}ALLOW → inoltra al tool{"\n"}REQUIRE_APPROVAL → sospende e attende{"\n"}BLOCK → rifiuta senza inoltrare{"\n"}  ↓{"\n"}Audit event + versione policy</div>
          <h3 style={{fontSize:13,margin:"24px 0 8px"}}>Primo perimetro di sviluppo</h3>
          <ul style={{paddingLeft:18,color:"#687589",fontSize:11,lineHeight:2}}><li>Un adapter supportato, non promesse di compatibilità universale.</li><li>Valutazione fail-closed se policy o servizio di controllo non sono disponibili.</li><li>Approvazioni umane prima dell'inoltro delle azioni sensibili.</li><li>Identità, isolamento dei workspace e registro persistente prima del rilascio pubblico.</li></ul>
        </>}
      </section>
    </div>
    <div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap",marginTop:18,color:"#8995a4",fontSize:9}}><span>FARO SANDBOX · BUILD DEMO 0.1</span><button onClick={reset} style={{border:0,background:"transparent",color:"#718096",fontSize:9,textDecoration:"underline"}}>Azzera dati locali e ripristina la demo</button></div>
  </div></main>;
}
