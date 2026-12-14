"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getOperatorSupabase } from "@/lib/operator/supabase";
import OperatorWorkflows from "./operator-workflows";
import OperatorAudit from "./operator-audit";
import "./operator.css";

type Department = "Tutti" | "Clinic Ops" | "Incasso" | "Buyer";
type StoredDepartment = "clinic_ops" | "incasso" | "buyer";
type TaskStatus = "queued" | "running" | "needs_approval" | "completed" | "failed" | "cancelled";
type Task = { id: string; department: Exclude<Department,"Tutti">; title: string; detail: string; status: "Da iniziare" | "In lavorazione" | "Da approvare" | "Completata" | "Bloccata" | "Annullata"; time: string; dueAt: string | null; priority: number };
const departmentToDb: Record<Exclude<Department,"Tutti">,StoredDepartment> = { "Clinic Ops":"clinic_ops", Incasso:"incasso", Buyer:"buyer" };
const departmentFromDb: Record<StoredDepartment,Exclude<Department,"Tutti">> = { clinic_ops:"Clinic Ops", incasso:"Incasso", buyer:"Buyer" };
const statusFromDb = (status: TaskStatus): Task["status"] => ({ queued: "Da iniziare", running: "In lavorazione", needs_approval: "Da approvare", completed: "Completata", failed: "Bloccata", cancelled: "Annullata" } as const)[status];
const statusToDb = (status: Task["status"]): TaskStatus => ({ "Da iniziare": "queued", "In lavorazione": "running", "Da approvare": "needs_approval", "Completata": "completed", "Bloccata": "failed", "Annullata": "cancelled" } as const)[status];
const departments = [
  { name: "Clinic Ops" as const, icon: "✚", label: "Coordinamento amministrativo", description: "Organizza pratiche, documenti richiesti e attività interne dello studio.", items: ["Checklist", "Scadenze", "Note operative"], tone: "mint" },
  { name: "Incasso" as const, icon: "€", label: "Controllo manuale degli incassi", description: "Tieni sotto controllo attività su fatture, scadenze e solleciti, senza collegamenti bancari.", items: ["Registro fatture", "Scadenze", "Importazione CSV"], tone: "blue" },
  { name: "Buyer" as const, icon: "↗", label: "Gestione delle attività di acquisto", description: "Raccogli incarichi, verifiche fornitori e confronti da completare. Nessun ordine automatico.", items: ["Richieste interne", "Preventivi", "Confronto prezzi"], tone: "violet" },
];
export default function OperatorClient() {
  const supabase = useMemo(() => getOperatorSupabase(), []);
  const [session,setSession] = useState<Session|null>(null);
  const [workspaceId,setWorkspaceId] = useState<string|null>(null);
  const [workspaceName,setWorkspaceName] = useState("La mia azienda");
  const [active,setActive] = useState<Department>("Tutti");
  const [tasks,setTasks] = useState<Task[]>([]);
  const [selected,setSelected] = useState<string|null>(null);
  const [showNew,setShowNew] = useState(false);
  const [newTitle,setNewTitle] = useState("");
  const [newDescription,setNewDescription] = useState("");
  const [newDueAt,setNewDueAt] = useState("");
  const [newPriority,setNewPriority] = useState(3);
  const [editingTaskId,setEditingTaskId] = useState<string|null>(null);
  const [newDepartment,setNewDepartment] = useState<Exclude<Department,"Tutti">>("Incasso");
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [newPassword,setNewPassword] = useState("");
  const [confirmPassword,setConfirmPassword] = useState("");
  const [recoveryMode,setRecoveryMode] = useState(false);
  const [company,setCompany] = useState("");
  const [authMode,setAuthMode] = useState<"login"|"signup">("signup");
  const [showAuth,setShowAuth] = useState(false);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  const [loading,setLoading] = useState(true);

  const loadWorkspace = useCallback(async (userId:string) => {
    if (!supabase) return;
    const membership = await supabase.from("operator_memberships").select("workspace_id,role").eq("user_id",userId).limit(1).maybeSingle();
    if (membership.error) throw membership.error;
    if (!membership.data) { setWorkspaceId(null); return; }
    const wid = membership.data.workspace_id as string;
    const workspace = await supabase.from("operator_workspaces").select("id,name").eq("id",wid).single();
    if (workspace.error) throw workspace.error;
    setWorkspaceId(wid); setWorkspaceName(workspace.data.name);
    const result = await supabase.from("operator_tasks").select("id,department,title,description,status,created_at,due_at,priority").eq("workspace_id",wid).order("created_at",{ascending:false}).limit(100);
    if (result.error) throw result.error;
    setTasks((result.data||[]).map((row:any)=>({id:row.id,department:departmentFromDb[row.department as StoredDepartment],title:row.title,detail:row.description||"",status:statusFromDb(row.status as TaskStatus),time:new Date(row.created_at).toLocaleString("it-IT",{dateStyle:"short",timeStyle:"short"}),dueAt:row.due_at||null,priority:row.priority??3})));
  },[supabase]);

  useEffect(()=>{
    if(!supabase){setLoading(false);return;}
    supabase.auth.getSession().then(async ({data,error})=>{if(error) setNotice(error.message);setSession(data.session);if(data.session)try{await loadWorkspace(data.session.user.id)}catch(e){setNotice(e instanceof Error?e.message:"Errore caricamento workspace")}setLoading(false)});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,next)=>{setSession(next);if(!next){setWorkspaceId(null);setTasks([]);setRecoveryMode(false);setNewPassword("");setConfirmPassword("")}else if(event==="PASSWORD_RECOVERY"){setRecoveryMode(true);setShowAuth(true);setNotice("");}else if(event==="SIGNED_IN"){void Promise.resolve().then(()=>loadWorkspace(next.user.id)).catch(e=>setNotice(e instanceof Error?e.message:"Errore caricamento workspace"));}});
    return ()=>subscription.unsubscribe();
  },[supabase,loadWorkspace]);

  async function authenticate(){
    if(!supabase)return; setBusy(true);setNotice("");
    try{
      const result=authMode==="signup"
        ? await supabase.auth.signUp({email:email.trim(),password})
        : await supabase.auth.signInWithPassword({email:email.trim(),password});
      if(result.error)throw result.error;
      if(!result.data.session){setNotice("Registrazione ricevuta. Controlla la casella email per confermare l'indirizzo, poi accedi.");return;}
      if (!result.data.user) throw new Error("Account non disponibile dopo l’accesso.");
      setSession(result.data.session);
      await loadWorkspace(result.data.user.id);
      setNotice("Accesso effettuato. I dati vengono salvati nel workspace aziendale.");
    }catch(e){setNotice(e instanceof Error?e.message:"Accesso non riuscito")}finally{setBusy(false)}
  }
  async function sendPasswordReset(){
    if(!supabase)return;
    if(!email.trim().includes("@")){setNotice("Inserisci prima l'indirizzo email del tuo account.");return;}
    setBusy(true);setNotice("");
    try{const result=await supabase.auth.resetPasswordForEmail(email.trim());if(result.error)throw result.error;setNotice("Se l'indirizzo è associato a un account, riceverai un link per impostare una nuova password.");}
    catch(e){setNotice(e instanceof Error?e.message:"Invio del link non riuscito.");}
    finally{setBusy(false);}
  }
  async function saveNewPassword(){
    if(!supabase||newPassword.length<8){setNotice("La nuova password deve contenere almeno 8 caratteri.");return;}if(newPassword!==confirmPassword){setNotice("Le due password non coincidono.");return;}
    setBusy(true);setNotice("");
    try{const result=await supabase.auth.updateUser({password:newPassword});if(result.error)throw result.error;setRecoveryMode(false);setNewPassword("");setConfirmPassword("");if(result.data.user)await loadWorkspace(result.data.user.id);setNotice("Password aggiornata correttamente.");}
    catch(e){setNotice(e instanceof Error?e.message:"Aggiornamento della password non riuscito.");}
    finally{setBusy(false);}
  }
  async function createWorkspace(){
    if(!supabase||!session)return; const name=company.trim();
    if(name.length<2){setNotice("Inserisci il nome dell'azienda (almeno 2 caratteri).");return}
    setBusy(true);
    try{
      const result=await supabase.from("operator_workspaces").insert({name,created_by:session.user.id}).select("id,name").single();
      if(result.error)throw result.error;
      setWorkspaceId(result.data.id);setWorkspaceName(result.data.name);
      setTasks([]);
      setNotice("Workspace creato. Ora puoi inserire le attività reali della tua azienda: nessun dato dimostrativo è stato aggiunto.");
    }catch(e){setNotice(e instanceof Error?e.message:"Creazione workspace non riuscita")}finally{setBusy(false)}
  }
  async function addTask(){
    if(!supabase||!workspaceId||!session||!newTitle.trim())return;setBusy(true);
    try{
      const payload={department:departmentToDb[newDepartment],title:newTitle.trim(),description:newDescription.trim(),due_at:newDueAt?new Date(newDueAt).toISOString():null,priority:newPriority};
      const result=editingTaskId
        ? await supabase.from("operator_tasks").update({...payload,updated_at:new Date().toISOString()}).eq("id",editingTaskId).eq("workspace_id",workspaceId).select("id,department,title,description,status,created_at,due_at,priority").single()
        : await supabase.from("operator_tasks").insert({...payload,workspace_id:workspaceId,status:"queued",created_by:session.user.id}).select("id,department,title,description,status,created_at,due_at,priority").single();
      if(result.error)throw result.error;
      const row=result.data;
      const saved:Task={id:row.id,department:departmentFromDb[row.department as StoredDepartment],title:row.title,detail:row.description||"",status:statusFromDb(row.status as TaskStatus),time:new Date(row.created_at).toLocaleString("it-IT",{dateStyle:"short",timeStyle:"short"}),dueAt:row.due_at||null,priority:row.priority??3};
      setTasks(cur=>editingTaskId?cur.map(t=>t.id===editingTaskId?saved:t):[saved,...cur]);
      setNewTitle("");setNewDescription("");setNewDueAt("");setNewPriority(3);setEditingTaskId(null);setShowNew(false);setNotice(editingTaskId?"Attività aggiornata. Le modifiche sono state salvate nel workspace.":"Attività salvata nel database aziendale. Nessuna azione esterna è stata avviata.");
    }catch(e){setNotice(e instanceof Error?e.message:"Salvataggio non riuscito")}finally{setBusy(false)}
  }
  async function updateTask(id:string,nextStatus:Task["status"]){
    if(!supabase)return;setBusy(true);
    try{const result=await supabase.from("operator_tasks").update({status:statusToDb(nextStatus),updated_at:new Date().toISOString()}).eq("id",id).eq("workspace_id",workspaceId).select("id").single();if(result.error)throw result.error;setTasks(cur=>cur.map(t=>t.id===id?{...t,status:nextStatus}:t));setSelected(null);setNotice(`Stato aggiornato: ${nextStatus.toLowerCase()}. La modifica riguarda solo il workspace.`);}
    catch(e){setNotice(e instanceof Error?e.message:"Aggiornamento non riuscito")}finally{setBusy(false)}
  }
  const visibleTasks=tasks.filter(t=>active==="Tutti"||t.department===active);
  const inProgress=visibleTasks.filter(t=>t.status==="In lavorazione").length;
  const dueSoon=visibleTasks.filter(t=>t.dueAt&&new Date(t.dueAt).getTime()<=Date.now()+7*24*60*60*1000&&t.status!=="Completata"&&t.status!=="Annullata").length;
  if(loading&&session)return <main className="op-auth-shell"><div className="op-auth-card">Caricamento workspace…</div></main>;
  if(!supabase)return <main className="op-auth-shell"><div className="op-auth-card"><div className="op-brand-mark">O</div><h1>Operator</h1><p>Configurazione database mancante. L'accesso aziendale non è ancora attivo.</p><small>Controllare le variabili NEXT_PUBLIC_OPERATOR_SUPABASE_URL e NEXT_PUBLIC_OPERATOR_SUPABASE_PUBLISHABLE_KEY.</small></div></main>;
  if(recoveryMode&&session)return <main className="op-auth-shell"><section className="op-auth-card"><div className="op-brand-mark">O</div><div className="op-eyebrow">SICUREZZA ACCOUNT</div><h1>Imposta una nuova password</h1><p>Scegli una password di almeno 8 caratteri per proteggere il tuo workspace.</p><label className="op-field">Nuova password<input type="password" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="Almeno 8 caratteri"/></label><label className="op-field">Conferma nuova password<input type="password" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Ripeti la password"/></label><button className="op-primary op-auth-submit" disabled={busy||newPassword.length<8||newPassword!==confirmPassword} onClick={saveNewPassword}>{busy?"Aggiornamento…":"Salva nuova password"}</button>{notice&&<p className="op-auth-notice" role="status">{notice}</p>}</section></main>;
  if(!session&&!showAuth)return <main className="op-public-preview">
    <header className="op-preview-header"><a className="op-brand" href="#"><span className="op-brand-mark">O</span><span>operator<span className="op-brand-dot">.</span></span></a><span className="op-preview-note">PIATTAFORMA OPERATIVA AZIENDALE</span><button className="op-primary" onClick={()=>{setShowAuth(true);setAuthMode("signup")}}>Accedi / Crea account</button></header>
    <section className="op-preview-hero"><div className="op-eyebrow">UN SOLO CENTRO OPERATIVO</div><h1>Il lavoro operativo,<br/><em>sotto il tuo controllo.</em></h1><p>Scopri i tre reparti. Con un account puoi gestire checklist, registrare fatture, importare CSV e confrontare preventivi. Automazioni e integrazioni esterne non sono ancora attive.</p><button className="op-primary" onClick={()=>{setShowAuth(true);setAuthMode("signup")}}>Crea il tuo workspace <span>→</span></button><div className="op-preview-trust">ANTEPRIMA PUBBLICA · NESSUNA REGISTRAZIONE PER ESPLORARE</div></section>
    <section className="op-preview-modules">{departments.map(d=><article className="op-department-card" key={d.name}><div className={"op-dept-icon "+d.tone}>{d.icon}</div><div className="op-dept-arrow">↗</div><h3>{d.name}</h3><b>{d.label}</b><p>{d.description}</p><div className="op-chip-row">{d.items.map(i=><span key={i}>{i}</span>)}</div><button className="op-preview-link" onClick={()=>{setShowAuth(true);setAuthMode("signup")}}>Attiva nel workspace →</button></article>)}</section>
    <section className="op-preview-bottom"><div><div className="op-eyebrow">COME FUNZIONA</div><h2>Prima esplori.<br/>Poi accedi quando ti serve.</h2><p>Puoi consultare liberamente questa anteprima. Per creare attività, salvare dati e usare gli strumenti aziendali basta un account.</p></div><div className="op-preview-steps"><div><b>01</b><span>Esplora i reparti e capisci cosa puoi fare.</span></div><div><b>02</b><span>Crea un account con email e password.</span></div><div><b>03</b><span>Il tuo accesso resta memorizzato e ritrovi il workspace alle visite successive.</span></div></div></section>
    <footer className="op-preview-footer">Operator · Anteprima pubblica · Usa solo dati di prova o anonimizzati.</footer>
  </main>;
  if(!session&&showAuth)return <main className="op-auth-shell"><section className="op-auth-card"><button className="op-auth-switch" onClick={()=>setShowAuth(false)}>← Torna all'anteprima</button><div className="op-brand-mark">O</div><div className="op-eyebrow">AREA AZIENDALE</div><h1>{authMode==="signup"?"Crea il workspace della tua azienda":"Bentornato"}</h1><p>Accedi per salvare attività e usare tutte le funzioni aziendali.</p><label className="op-field">Email aziendale<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="nome@azienda.it"/></label><label className="op-field">Password<input type="password" autoComplete={authMode==="signup"?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Almeno 8 caratteri"/></label><button className="op-primary op-auth-submit" disabled={busy||!email.includes("@")||password.length<8} onClick={authenticate}>{busy?"Attendere…":authMode==="signup"?"Crea account":"Accedi"}</button><button className="op-auth-switch" onClick={()=>setAuthMode(m=>m==="signup"?"login":"signup")}>{authMode==="signup"?"Hai già un account? Accedi":"Non hai un account? Registrati"}</button>{authMode==="login"&&<button className="op-auth-switch" disabled={busy} onClick={sendPasswordReset}>Hai dimenticato la password?</button>}{notice&&<p className="op-auth-notice" role="status">{notice}</p>}<small>Accesso persistente: non dovrai registrarti a ogni visita. Usa dati di prova o anonimizzati.</small></section></main>;
  if(!workspaceId)return <main className="op-auth-shell"><section className="op-auth-card"><div className="op-brand-mark">O</div><div className="op-eyebrow">CONFIGURAZIONE INIZIALE</div><h1>Crea il workspace aziendale</h1><p>Il workspace separa le attività della tua azienda da quelle di ogni altro cliente.</p><label className="op-field">Nome azienda<input value={company} onChange={e=>setCompany(e.target.value)} placeholder="Es. Studio Rossi"/></label><button className="op-primary op-auth-submit" disabled={busy||company.trim().length<2} onClick={createWorkspace}>{busy?"Creazione…":"Crea workspace"}</button><button className="op-auth-switch" onClick={async()=>{await supabase.auth.signOut();setShowAuth(false);setNotice("");}}>Esci</button>{notice&&<p className="op-auth-notice">{notice}</p>}</section></main>;

  return <main className="op-shell"><aside className="op-sidebar"><a className="op-brand" href="#" aria-label="Operator home"><span className="op-brand-mark">O</span><span>operator<span className="op-brand-dot">.</span></span></a><div className="op-workspace-label">WORKSPACE</div><button className={active==="Tutti"?"op-nav active":"op-nav"} onClick={()=>setActive("Tutti")}><span>▦</span> Panoramica</button><div className="op-workspace-label">REPARTI</div>{departments.map(d=><button key={d.name} className={active===d.name?"op-nav active":"op-nav"} onClick={()=>setActive(d.name)}><span>{d.icon}</span>{d.name}</button>)}<div className="op-workspace-label">CONTROLLO</div><button className="op-nav" onClick={()=>document.getElementById("op-audit")?.scrollIntoView({behavior:"smooth",block:"start"})}><span>☷</span> Registro attività</button><div className="op-sidebar-bottom"><div className="op-avatar">{workspaceName.slice(0,1).toUpperCase()}</div><div><b>{workspaceName}</b><small>{session?.user.email ?? "Account aziendale"}</small></div><button className="op-logout" onClick={async()=>{await supabase.auth.signOut();setShowAuth(false);setNotice("");}}>Esci</button></div></aside>
  <section className="op-main"><header className="op-topbar"><div className="op-breadcrumb">{workspaceName} <span>/</span> {active==="Tutti"?"Panoramica":active}</div><div className="op-top-actions"><span className="op-demo-pill"><i/> PILOTA</span><button className="op-help" onClick={()=>setNotice("Usa dati fittizi o anonimizzati. Ogni azione esterna resta disabilitata.")}>Guida</button><button className="op-mobile-logout" onClick={async()=>{await supabase.auth.signOut();setShowAuth(false);setNotice("");}}>Esci</button><div className="op-user">{workspaceName.slice(0,1).toUpperCase()}</div></div></header>
  <div className="op-content"><div className="op-welcome-row"><div><div className="op-eyebrow">IL TUO OPERATORE AZIENDALE</div><h1>{active==="Tutti"?<>Il lavoro procede.<br/><em>Tu mantieni il controllo.</em></>:active}</h1><p>Un unico centro operativo per attività amministrative, acquisti e processi di studio.</p></div><button className="op-primary" onClick={()=>{setEditingTaskId(null);setNewTitle("");setNewDescription("");setNewDueAt("");setNewPriority(3);setNewDepartment(active==="Tutti"?"Incasso":active);setShowNew(true)}}>＋ Nuova attività</button></div>
  {notice&&<div className="op-notice" role="status"><span>ⓘ</span><p>{notice}</p><button aria-label="Chiudi avviso" onClick={()=>setNotice("")}>×</button></div>}
  <div className="op-metrics"><article className="op-metric"><div className="op-metric-label">ATTIVITÀ TOTALI</div><strong>{String(tasks.length).padStart(2,"0")}</strong><small>Nel workspace aziendale</small><span className="op-metric-icon">▦</span></article><article className="op-metric"><div className="op-metric-label">IN LAVORAZIONE</div><strong>{String(inProgress).padStart(2,"0")}</strong><small>Attività avviate</small><span className="op-metric-icon amber">◷</span></article><article className="op-metric"><div className="op-metric-label">SCADENZE ATTIVITÀ</div><strong>{String(dueSoon).padStart(2,"0")}</strong><small>Attività scadute o entro 7 giorni</small><span className="op-metric-icon violet">⌘</span></article></div>
  {active==="Tutti"&&<section className="op-section"><div className="op-section-heading"><div><div className="op-eyebrow">PIATTAFORMA</div><h2>I tuoi reparti</h2></div><span className="op-muted">Seleziona un reparto per vedere le attività</span></div><div className="op-department-grid">{departments.map(d=><button key={d.name} className="op-department-card" onClick={()=>setActive(d.name)}><div className={"op-dept-icon "+d.tone}>{d.icon}</div><div className="op-dept-arrow">↗</div><h3>{d.name}</h3><b>{d.label}</b><p>{d.description}</p><div className="op-chip-row">{d.items.map(i=><span key={i}>{i}</span>)}</div></button>)}</div></section>}
  <section className="op-section"><div className="op-section-heading"><div><div className="op-eyebrow">CENTRALE OPERATIVA</div><h2>{active==="Tutti"?"Attività recenti":"Attività del reparto"}</h2></div><div className="op-filter">{(["Tutti","Clinic Ops","Incasso","Buyer"] as Department[]).map(f=><button key={f} className={active===f?"selected":""} onClick={()=>setActive(f)}>{f}</button>)}</div></div><div className="op-task-list">{visibleTasks.length===0&&<div className="op-empty"><span className="op-empty-icon">▦</span><strong>Nessuna attività ancora</strong><p>Crea il primo incarico e assegna reparto, priorità e scadenza.</p><button className="op-primary" onClick={()=>{setEditingTaskId(null);setNewTitle("");setNewDescription("");setNewDueAt("");setNewPriority(3);setNewDepartment(active==="Tutti"?"Incasso":active);setShowNew(true)}}>Crea la prima attività</button></div>}{visibleTasks.map(t=><article className="op-task" key={t.id}><div className={"op-task-symbol "+(t.department==="Clinic Ops"?"mint":t.department==="Buyer"?"violet":"blue")}>{t.department==="Clinic Ops"?"✚":t.department==="Buyer"?"↗":"€"}</div><div className="op-task-copy"><div><b>{t.title}</b><span className="op-task-dept">{t.department}</span></div><p>{t.detail}</p></div><span className="op-task-time">{t.time}</span>{t.dueAt&&<span className="op-task-deadline">Scade {new Date(t.dueAt).toLocaleDateString("it-IT")}</span>}<span className={"op-status "+(t.status==="Da approvare"?"pending":t.status==="Completata"?"done":t.status==="Bloccata"?"failed":t.status==="Annullata"?"cancelled":t.status==="Da iniziare"?"queued":"running")}>{t.status}</span><button className="op-row-action" onClick={()=>setSelected(t.id)}>Apri <span>→</span></button></article>)}</div></section>
  {active!=="Tutti"&&workspaceId&&session&&<OperatorWorkflows supabase={supabase} workspaceId={workspaceId} userId={session.user.id} active={active}/>}
  <OperatorAudit supabase={supabase} workspaceId={workspaceId}/>
  <section className="op-bottom-grid"><article className="op-panel"><div className="op-section-heading"><div><div className="op-eyebrow">GOVERNANCE</div><h2>Controllo delle azioni</h2></div><span className="op-shield">✓</span></div><div className="op-control-line"><span>Invio comunicazioni</span><b>Disattivato nel pilota</b></div><div className="op-control-line"><span>Emissione ordini</span><b>Disattivato nel pilota</b></div><div className="op-control-line"><span>Modifiche contabili</span><b>Disattivato nel pilota</b></div><div className="op-control-line"><span>Dati sanitari e clinici</span><b className="blocked">Non abilitati</b></div></article><article className="op-panel op-agent-panel"><div className="op-agent-orb">✳</div><div><div className="op-eyebrow">OPERATORE</div><h2>Workspace persistente attivo</h2><p>Le attività sono salvate nel database e isolate per azienda. Motore AI e integrazioni esterne restano disattivati in questa prova.</p><span className="op-setup-label">DATABASE COLLEGATO · AZIONI ESTERNE BLOCCATE</span></div></article></section><footer className="op-footer">Operator · Ambiente pilota · Usa dati di prova o anonimizzati · Nessuna azione esterna viene eseguita.</footer></div></section>
  {selected&&<div className="op-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null)}}><section className="op-modal"><button className="op-modal-close" onClick={()=>setSelected(null)}>×</button><div className="op-eyebrow">DETTAGLIO ATTIVITÀ</div>{(()=>{const t=tasks.find(x=>x.id===selected);if(!t)return null;return <><h2>{t.title}</h2><p>{t.detail}</p><div className="op-modal-meta"><span>{t.department}</span><span>{t.time}</span><span>Priorità: {({1:"Critica",2:"Alta",3:"Normale",4:"Bassa",5:"Minima"} as Record<number,string>)[t.priority]||"Normale"}</span>{t.dueAt&&<span>Scadenza: {new Date(t.dueAt).toLocaleString("it-IT",{dateStyle:"short",timeStyle:"short"})}</span>}<span className={"op-status "+(t.status==="Da approvare"?"pending":t.status==="Completata"?"done":t.status==="Bloccata"?"failed":t.status==="Annullata"?"cancelled":t.status==="Da iniziare"?"queued":"running")}>{t.status}</span></div><div className="op-modal-note">La modifica aggiorna solo lo stato interno dell'incarico. Non invia comunicazioni, non paga e non ordina.</div><div className="op-modal-actions"><button className="op-secondary" onClick={()=>{setEditingTaskId(t.id);setNewDepartment(t.department);setNewTitle(t.title);setNewDescription(t.detail);setNewDueAt(t.dueAt?new Date(new Date(t.dueAt).getTime()-new Date(t.dueAt).getTimezoneOffset()*60000).toISOString().slice(0,16):"");setNewPriority(t.priority);setSelected(null);setShowNew(true)}}>Modifica dettagli</button><button className="op-secondary" onClick={()=>setSelected(null)}>Chiudi</button>{(t.status==="Completata"||t.status==="Bloccata")&&<button className="op-secondary" disabled={busy} onClick={()=>updateTask(t.id,"In lavorazione")}>Riapri attività</button>}{t.status==="Da iniziare"&&<button className="op-secondary" disabled={busy} onClick={()=>updateTask(t.id,"In lavorazione")}>Avvia attività</button>}{t.status!=="Completata"&&t.status!=="Annullata"&&<button className="op-primary" disabled={busy} onClick={()=>updateTask(t.id,"Completata")}>Segna completata</button>}{t.status!=="Bloccata"&&t.status!=="Completata"&&t.status!=="Annullata"&&<button className="op-secondary" disabled={busy} onClick={()=>updateTask(t.id,"Bloccata")}>Segna bloccata</button>}{t.status!=="Completata"&&t.status!=="Annullata"&&<button className="op-secondary" disabled={busy} onClick={()=>updateTask(t.id,"Annullata")}>Annulla</button> }</div></>})()}</section></div>}
  {showNew&&<div className="op-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setShowNew(false)}}><section className="op-modal"><button className="op-modal-close" onClick={()=>setShowNew(false)}>×</button><div className="op-eyebrow">{editingTaskId?"MODIFICA ATTIVITÀ":"NUOVA ATTIVITÀ"}</div><h2>{editingTaskId?"Aggiorna l’incarico":"Crea un incarico"}</h2><p>L'incarico viene salvato nel workspace aziendale.</p><label className="op-field">Reparto<select value={newDepartment} onChange={e=>setNewDepartment(e.target.value as Exclude<Department,"Tutti">)}><option>Incasso</option><option>Buyer</option><option>Clinic Ops</option></select></label><label className="op-field">Titolo attività<input autoFocus maxLength={240} value={newTitle} onChange={e=>setNewTitle(e.target.value)} placeholder="Es. Verificare preventivo fornitore"/></label><label className="op-field">Dettagli (facoltativi)<textarea maxLength={12000} rows={3} value={newDescription} onChange={e=>setNewDescription(e.target.value)} placeholder="Aggiungi contesto, passaggi da svolgere o riferimenti interni"/></label><label className="op-field">Scadenza (facoltativa)<input type="datetime-local" value={newDueAt} onChange={e=>setNewDueAt(e.target.value)}/></label><label className="op-field">Priorità<select value={newPriority} onChange={e=>setNewPriority(Number(e.target.value))}><option value={1}>Critica</option><option value={2}>Alta</option><option value={3}>Normale</option><option value={4}>Bassa</option><option value={5}>Minima</option></select></label><div className="op-modal-actions"><button className="op-secondary" onClick={()=>setShowNew(false)}>Annulla</button><button className="op-primary" disabled={busy||!newTitle.trim()} onClick={addTask}>{busy?"Salvataggio…":editingTaskId?"Salva modifiche":"Salva attività"}</button></div></section></div>}
  </main>;
}
