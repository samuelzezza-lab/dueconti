"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { usernameAuth } from "@/lib/samuel-username-auth";

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://cetoufgylarhsvjbmbxb.supabase.co";
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_ZB8wJti6f9vNVNjd_j4YHg_mXt6fypP";
const SESSION_KEY = "fuorisede-auth-v1";
type Session = { access_token: string; refresh_token: string; expires_at: number; user: { id: string; email?: string } };
type Account = { id: string; name: string; account_type: "personal" | "shared"; owner_user_id: string | null; household_id: string | null; opening_balance: number; households?: { name: string } };
type Transaction = { id: string; account_id: string; transaction_type: "income" | "expense"; amount: number; category: string; description: string; occurred_on: string; notes?: string | null };
type Budget = { id: string; period_start: string; category: string | null; limit_amount: number };
type Goal = { id: string; title: string; target_amount: number; saved_amount: number; target_date: string | null; status: string };
type Recurring = { id: string; transaction_type: "income" | "expense"; description: string; category: string; amount: number; frequency: "weekly" | "monthly" | "yearly"; next_due_on: string; active: boolean };
type Tab = "overview" | "movements" | "budget" | "analysis" | "goals" | "recurring";

async function authRequest(path: string, body: unknown) {
  const response = await fetch(SB_URL + "/auth/v1/" + path, { method: "POST", headers: { "Content-Type": "application/json", apikey: SB_KEY }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.msg || data.message || data.error_description || "Accesso non riuscito.");
  return data;
}
async function api<T = any>(path: string, session: Session, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("apikey", SB_KEY);
  headers.set("Authorization", "Bearer " + session.access_token);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const response = await fetch(SB_URL + "/rest/v1/" + path, { ...options, headers });
  const raw = await response.text();
  let data: any = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!response.ok) throw new Error(data?.message || data?.details || data?.hint || "Operazione non riuscita.");
  return data as T;
}
function today() { const date = new Date(); return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function monthStart() { return today().slice(0, 7) + "-01"; }
function money(value: number) { return Number(value || 0).toLocaleString("it-IT", { style: "currency", currency: "EUR" }); }
function numberValue(value: string) { const n = Number(value.replace(",", ".")); return Number.isFinite(n) ? n : 0; }
function nextDue(date: string, frequency: string) {
  const value = new Date(date + "T12:00:00");
  if (frequency === "weekly") value.setDate(value.getDate() + 7);
  else if (frequency === "yearly") value.setFullYear(value.getFullYear() + 1);
  else value.setMonth(value.getMonth() + 1);
  return new Date(value.getTime() - value.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
const categories = ["Casa", "Alimentari", "Trasporti", "Università", "Salute", "Utenze", "Abbonamenti", "Tempo libero", "Lavoro", "Borsa di studio", "Stipendio", "Altro"];

export default function FinanceDashboard() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [recoverMode, setRecoverMode] = useState(false);
  const [recoveryInput, setRecoveryInput] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [recurring, setRecurring] = useState<Recurring[]>([]);
  const [tab, setTab] = useState<Tab>("overview");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [groupName, setGroupName] = useState("");
  const [memberName, setMemberName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [showGroup, setShowGroup] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [transactionType, setTransactionType] = useState<"expense" | "income">("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Alimentari");
  const [description, setDescription] = useState("");
  const [occurredOn, setOccurredOn] = useState(today());
  const [notes, setNotes] = useState("");
  const [editingId, setEditingId] = useState("");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [goalTitle, setGoalTitle] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalDate, setGoalDate] = useState("");
  const [goalContribution, setGoalContribution] = useState("");
  const [recDescription, setRecDescription] = useState("");
  const [recAmount, setRecAmount] = useState("");
  const [recCategory, setRecCategory] = useState("Casa");
  const [recType, setRecType] = useState<"expense" | "income">("expense");
  const [recFrequency, setRecFrequency] = useState<"weekly" | "monthly" | "yearly">("monthly");
  const [recDate, setRecDate] = useState(today());

  const refreshSession = useCallback(async (current: Session) => {
    if (current.expires_at > Date.now() / 1000 + 60) return current;
    const data = await authRequest("token?grant_type=refresh_token", { refresh_token: current.refresh_token });
    const next: Session = { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (data.expires_in || 3600), user: data.user || current.user };
    localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    setSession(next);
    return next;
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) setSession(JSON.parse(raw) as Session);
    } catch { localStorage.removeItem(SESSION_KEY); }
    setAuthReady(true);
  }, []);

  const loadAccounts = useCallback(async (current: Session) => {
    setLoading(true);
    setError("");
    try {
      const active = await refreshSession(current);
      const accountRows = await api<Account[]>("samuel_finance_accounts?select=*&order=created_at.asc", active);
      let nextAccounts = accountRows || [];
      let personal = nextAccounts.find(item => item.account_type === "personal");
      if (!personal) {
        const created = await api<Account[]>("samuel_finance_accounts?select=*", active, {
          method: "POST", headers: { Prefer: "return=representation" },
          body: JSON.stringify({ name: "Le mie finanze", owner_user_id: active.user.id, household_id: null, account_type: "personal", created_by: active.user.id })
        });
        personal = created[0];
        nextAccounts = [...nextAccounts, personal];
      }
      setAccounts(nextAccounts);
      setSelectedId(old => nextAccounts.some(item => item.id === old) ? old : personal!.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Non riesco a caricare le finanze.");
    } finally { setLoading(false); }
  }, [refreshSession]);

  const loadLedger = useCallback(async (current: Session, accountId: string) => {
    if (!accountId) return;
    setLoading(true);
    setError("");
    try {
      const active = await refreshSession(current);
      const filter = "account_id=eq." + accountId;
      const [tx, budgetRows, goalRows, recurringRows] = await Promise.all([
        api<Transaction[]>("samuel_finance_transactions?select=*&" + filter + "&order=occurred_on.desc,created_at.desc&limit=1000", active),
        api<Budget[]>("samuel_finance_budgets?select=*&" + filter + "&order=period_start.desc&limit=24", active),
        api<Goal[]>("samuel_finance_goals?select=*&" + filter + "&order=created_at.desc", active),
        api<Recurring[]>("samuel_finance_recurring?select=*&" + filter + "&order=next_due_on.asc", active)
      ]);
      setTransactions(tx || []);
      setBudgets(budgetRows || []);
      setGoals(goalRows || []);
      setRecurring(recurringRows || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Errore nel caricamento del bilancio.");
    } finally { setLoading(false); }
  }, [refreshSession]);

  useEffect(() => { if (session) void loadAccounts(session); }, [session, loadAccounts]);
  useEffect(() => { if (session && selectedId) void loadLedger(session, selectedId); }, [session, selectedId, loadLedger]);
  useEffect(() => { if (tab !== "overview" || selectedId) window.scrollTo(0, 0); }, [tab, selectedId]);

  const selected = accounts.find(item => item.id === selectedId) || null;
  const monthTransactions = useMemo(() => transactions.filter(item => item.occurred_on.slice(0, 7) === today().slice(0, 7)), [transactions]);
  const monthIncome = monthTransactions.filter(item => item.transaction_type === "income").reduce((sum, item) => sum + Number(item.amount), 0);
  const monthExpenses = monthTransactions.filter(item => item.transaction_type === "expense").reduce((sum, item) => sum + Number(item.amount), 0);
  const totalIncome = transactions.filter(item => item.transaction_type === "income").reduce((sum, item) => sum + Number(item.amount), 0);
  const totalExpenses = transactions.filter(item => item.transaction_type === "expense").reduce((sum, item) => sum + Number(item.amount), 0);
  const balance = Number(selected?.opening_balance || 0) + totalIncome - totalExpenses;
  const currentBudget = budgets.find(item => item.period_start === monthStart() && !item.category);
  const budgetPercent = currentBudget ? Math.min(100, Math.round(monthExpenses / Number(currentBudget.limit_amount) * 100)) : 0;
  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>();
    monthTransactions.filter(item => item.transaction_type === "expense").forEach(item => map.set(item.category, (map.get(item.category) || 0) + Number(item.amount)));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [monthTransactions]);
  const monthLabel = new Date().toLocaleDateString("it-IT", { month: "long", year: "numeric" });

  async function submitAuth(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const result = await usernameAuth(authMode === "signup" ? "register" : "login", {
        nickname: displayName,
        password,
      });
      const authSession = result.session;
      const next: Session = {
        access_token: authSession.access_token,
        refresh_token: authSession.refresh_token,
        expires_at: authSession.expires_at || Math.floor(Date.now() / 1000) + (authSession.expires_in || 3600),
        user: authSession.user,
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
      setSession(next);
      setRecoveryCode(result.recovery_code || "");
      setNotice(authMode === "signup" ? "Account creato. Salva il codice di recupero prima di continuare." : "Accesso effettuato.");
      setPassword("");
    } catch (e) { setError(e instanceof Error ? e.message : "Accesso non riuscito."); }
    finally { setBusy(false); }
  }
  async function submitRecovery(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const result = await usernameAuth("recover", {
        nickname: displayName,
        password,
        recoveryCode: recoveryInput,
      });
      const authSession = result.session;
      const next: Session = {
        access_token: authSession.access_token,
        refresh_token: authSession.refresh_token,
        expires_at: authSession.expires_at || Math.floor(Date.now() / 1000) + (authSession.expires_in || 3600),
        user: authSession.user,
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
      setSession(next);
      setRecoveryCode(result.recovery_code || "");
      setPassword(""); setRecoveryInput(""); setRecoverMode(false);
      setNotice("Password aggiornata. Salva il nuovo codice di recupero: quello precedente non è più valido.");
    } catch (e) { setError(e instanceof Error ? e.message : "Recupero non riuscito."); }
    finally { setBusy(false); }
  }
  function signOut() { localStorage.removeItem(SESSION_KEY); setSession(null); setAccounts([]); setSelectedId(""); setTransactions([]); setRecoveryCode(""); }

  async function saveTransaction(event: FormEvent) {
    event.preventDefault();
    if (!session || !selected || numberValue(amount) <= 0 || !description.trim()) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const body = { account_id: selected.id, transaction_type: transactionType, amount: numberValue(amount), category, description: description.trim(), occurred_on: occurredOn, notes: notes.trim() || null };
      if (editingId) await api("samuel_finance_transactions?id=eq." + editingId, session, { method: "PATCH", body: JSON.stringify(body) });
      else await api("samuel_finance_transactions", session, { method: "POST", body: JSON.stringify({ ...body, created_by: session.user.id }) });
      setAmount(""); setDescription(""); setNotes(""); setEditingId(""); setOccurredOn(today()); setNotice("Movimento salvato.");
      await loadLedger(session, selected.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Non riesco a salvare il movimento."); }
    finally { setBusy(false); }
  }
  function editTransaction(item: Transaction) {
    setEditingId(item.id); setTransactionType(item.transaction_type); setAmount(String(item.amount)); setCategory(item.category); setDescription(item.description); setOccurredOn(item.occurred_on); setNotes(item.notes || ""); setTab("movements");
  }
  async function deleteTransaction(id: string) {
    if (!session || !selected) return;
    setBusy(true); setError("");
    try { await api("samuel_finance_transactions?id=eq." + id, session, { method: "DELETE" }); setNotice("Movimento eliminato."); await loadLedger(session, selected.id); }
    catch (e) { setError(e instanceof Error ? e.message : "Eliminazione non riuscita."); }
    finally { setBusy(false); }
  }
  async function saveBudget(event: FormEvent) {
    event.preventDefault(); if (!session || !selected || numberValue(budgetAmount) <= 0) return;
    setBusy(true); setError("");
    try {
      if (currentBudget) await api("samuel_finance_budgets?id=eq." + currentBudget.id, session, { method: "PATCH", body: JSON.stringify({ limit_amount: numberValue(budgetAmount) }) });
      else await api("samuel_finance_budgets", session, { method: "POST", body: JSON.stringify({ account_id: selected.id, created_by: session.user.id, period_start: monthStart(), category: null, limit_amount: numberValue(budgetAmount) }) });
      setBudgetAmount(""); setNotice("Budget aggiornato."); await loadLedger(session, selected.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Non riesco a salvare il budget."); }
    finally { setBusy(false); }
  }
  async function createGoal(event: FormEvent) {
    event.preventDefault(); if (!session || !selected || !goalTitle.trim() || numberValue(goalTarget) <= 0) return;
    setBusy(true); setError("");
    try {
      await api("samuel_finance_goals", session, { method: "POST", body: JSON.stringify({ account_id: selected.id, created_by: session.user.id, title: goalTitle.trim(), target_amount: numberValue(goalTarget), target_date: goalDate || null }) });
      setGoalTitle(""); setGoalTarget(""); setGoalDate(""); setNotice("Obiettivo creato."); await loadLedger(session, selected.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Non riesco a creare l'obiettivo."); }
    finally { setBusy(false); }
  }
  async function contributeGoal(goal: Goal) {
    if (!session || !selected || numberValue(goalContribution) <= 0) return;
    setBusy(true); setError("");
    try {
      const next = Math.min(Number(goal.target_amount), Number(goal.saved_amount) + numberValue(goalContribution));
      await api("samuel_finance_goals?id=eq." + goal.id, session, { method: "PATCH", body: JSON.stringify({ saved_amount: next, status: next >= Number(goal.target_amount) ? "completed" : "active" }) });
      setGoalContribution(""); setNotice("Risparmio aggiunto all'obiettivo."); await loadLedger(session, selected.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Aggiornamento obiettivo non riuscito."); }
    finally { setBusy(false); }
  }
  async function createRecurring(event: FormEvent) {
    event.preventDefault(); if (!session || !selected || !recDescription.trim() || numberValue(recAmount) <= 0) return;
    setBusy(true); setError("");
    try {
      await api("samuel_finance_recurring", session, { method: "POST", body: JSON.stringify({ account_id: selected.id, created_by: session.user.id, transaction_type: recType, description: recDescription.trim(), category: recCategory, amount: numberValue(recAmount), frequency: recFrequency, next_due_on: recDate }) });
      setRecDescription(""); setRecAmount(""); setNotice("Movimento ricorrente aggiunto."); await loadLedger(session, selected.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Non riesco a salvare la ricorrenza."); }
    finally { setBusy(false); }
  }
  async function recordRecurring(item: Recurring) {
    if (!session || !selected) return;
    setBusy(true); setError("");
    try {
      await api("samuel_finance_transactions", session, { method: "POST", body: JSON.stringify({ account_id: selected.id, created_by: session.user.id, transaction_type: item.transaction_type, amount: item.amount, category: item.category, description: item.description, occurred_on: item.next_due_on, notes: "Registrato da movimento ricorrente" }) });
      await api("samuel_finance_recurring?id=eq." + item.id, session, { method: "PATCH", body: JSON.stringify({ next_due_on: nextDue(item.next_due_on, item.frequency), last_processed_on: item.next_due_on }) });
      setNotice("Movimento registrato e prossima scadenza aggiornata."); await loadLedger(session, selected.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Registrazione non riuscita."); }
    finally { setBusy(false); }
  }
  async function toggleRecurring(item: Recurring) {
    if (!session || !selected) return;
    setBusy(true);
    try { await api("samuel_finance_recurring?id=eq." + item.id, session, { method: "PATCH", body: JSON.stringify({ active: !item.active }) }); await loadLedger(session, selected.id); }
    catch (e) { setError(e instanceof Error ? e.message : "Aggiornamento non riuscito."); }
    finally { setBusy(false); }
  }

  async function createSharedGroup(event: FormEvent) {
    event.preventDefault(); if (!session || groupName.trim().length < 2 || memberName.trim().length < 2) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await api<any>("rpc/fuorisede_create_household", session, { method: "POST", body: JSON.stringify({ p_name: groupName.trim(), p_display_name: memberName.trim() }) });
      const household = Array.isArray(result) ? result[0] : result;
      const createdAccount = await api<Account[]>("samuel_finance_accounts?select=*", session, { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ name: groupName.trim() + " · Bilancio", owner_user_id: null, household_id: household.household_id, account_type: "shared", created_by: session.user.id }) });
      setInviteCode(String(household.invite_code)); setGroupName(""); setShowGroup(false); setNotice("Bilancio condiviso creato. Condividi il codice invito con gli altri membri.");
      await loadAccounts(session); if (createdAccount[0]) setSelectedId(createdAccount[0].id);
    } catch (e) { setError(e instanceof Error ? e.message : "Non riesco a creare il bilancio condiviso."); }
    finally { setBusy(false); }
  }
  async function joinSharedGroup(event: FormEvent) {
    event.preventDefault(); if (!session || !inviteCode.trim() || memberName.trim().length < 2) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const householdId = await api<string>("rpc/fuorisede_join_household", session, { method: "POST", body: JSON.stringify({ p_invite_code: inviteCode.trim(), p_display_name: memberName.trim() }) });
      let shared = await api<Account[]>("samuel_finance_accounts?select=*&household_id=eq." + householdId, session);
      if (!shared.length) {
        await api("samuel_finance_accounts", session, { method: "POST", body: JSON.stringify({ name: "Bilancio condiviso", owner_user_id: null, household_id: householdId, account_type: "shared", created_by: session.user.id }) });
        shared = await api<Account[]>("samuel_finance_accounts?select=*&household_id=eq." + householdId, session);
      }
      setShowJoin(false); setInviteCode(""); setNotice("Sei entrato nel bilancio condiviso."); await loadAccounts(session); if (shared[0]) setSelectedId(shared[0].id);
    } catch (e) { setError(e instanceof Error ? e.message : "Codice invito non valido o accesso non riuscito."); }
    finally { setBusy(false); }
  }

  if (!authReady) return <section className="finance-shell"><div className="finance-loading">Caricamento Samuel Finance…</div></section>;
  if (!session) return <section className="finance-shell">
    <div className="finance-auth-card">
      <div className="finance-kicker">SAMUEL / FINANCE</div>
      <h1>Le tue finanze,<br /><em>finalmente in ordine.</em></h1>
      <p>Accedi per creare il tuo bilancio personale e condividere un bilancio con la famiglia o i coinquilini. I dati restano sincronizzati tra i dispositivi.</p>
      {recoverMode ? <form onSubmit={submitRecovery} className="finance-form">
        <label>Nickname<input value={displayName} onChange={e => setDisplayName(e.target.value)} minLength={3} maxLength={24} required autoComplete="username" placeholder="Il tuo nickname" /></label>
        <label>Codice di recupero<input value={recoveryInput} onChange={e => setRecoveryInput(e.target.value)} minLength={40} maxLength={48} required autoComplete="off" placeholder="Incolla il codice di 40 caratteri" /></label>
        <label>Nuova password<input type="password" value={password} onChange={e => setPassword(e.target.value)} minLength={10} required autoComplete="new-password" placeholder="Almeno 10 caratteri" /></label>
        <button className="finance-primary" disabled={busy}>{busy ? "Attendi…" : "Reimposta password"}</button>
      </form> : <form onSubmit={submitAuth} className="finance-form">
        <label>Nickname<input value={displayName} onChange={e => setDisplayName(e.target.value)} minLength={3} maxLength={24} required autoComplete="username" placeholder="Es. samuele_20" /></label>
        <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} minLength={authMode === "signup" ? 10 : 1} required autoComplete={authMode === "signup" ? "new-password" : "current-password"} placeholder={authMode === "signup" ? "Almeno 10 caratteri" : "La tua password"} /></label>
        <button className="finance-primary" disabled={busy}>{busy ? "Attendi…" : authMode === "signup" ? "Crea account" : "Accedi"}</button>
      </form>}
      <button className="finance-link-button" onClick={() => { setRecoverMode(!recoverMode); setError(""); setNotice(""); }}>{recoverMode ? "Torna all'accesso" : "Hai dimenticato la password? Usa il codice di recupero"}</button>
      {!recoverMode && <button className="finance-link-button" onClick={() => { setAuthMode(authMode === "login" ? "signup" : "login"); setError(""); setNotice(""); }}>{authMode === "login" ? "Non hai un account? Registrati" : "Hai già un account? Accedi"}</button>}
      <p className="finance-auth-help">Nessuna email richiesta. Al momento della registrazione riceverai un codice di recupero: conservalo, perché serve se dimentichi la password.</p>
      {error && <p className="finance-error">{error}</p>}{notice && <p className="finance-notice">{notice}</p>}
    </div>
  </section>;

  const tabs: { id: Tab; label: string }[] = [{ id: "overview", label: "Panoramica" }, { id: "movements", label: "Movimenti" }, { id: "budget", label: "Budget" }, { id: "analysis", label: "Analisi" }, { id: "goals", label: "Obiettivi" }, { id: "recurring", label: "Ricorrenze" }];

  return <section className="finance-shell">
    <header className="finance-header">
      <div><div className="finance-kicker">SAMUEL / FINANCE</div><h1>Le tue finanze, <em>sotto controllo.</em></h1><p>Un unico spazio per gestire entrate, uscite e obiettivi.</p></div>
      <button className="finance-quiet" onClick={() => session && loadAccounts(session)} disabled={loading}>↻ Aggiorna</button>
    </header>
    {recoveryCode && <div className="finance-recovery-banner"><div><b>Il tuo codice di recupero</b><p>Salvalo in un posto sicuro. Non verrà mostrato di nuovo dopo aver chiuso questa schermata.</p><code>{recoveryCode}</code></div><div><button onClick={() => void navigator.clipboard?.writeText(recoveryCode)}>Copia codice</button><button onClick={() => setRecoveryCode("")}>L'ho salvato</button></div></div>}
    <div className="finance-account-bar">
      <label>Bilancio attivo<select value={selectedId} onChange={e => setSelectedId(e.target.value)}>{accounts.map(item => <option key={item.id} value={item.id}>{item.account_type === "shared" ? "Condiviso · " : "Personale · "}{item.name}</option>)}</select></label>
      <div className="finance-account-actions"><button onClick={() => { setShowGroup(!showGroup); setShowJoin(false); }}>+ Crea bilancio condiviso</button><button onClick={() => { setShowJoin(!showJoin); setShowGroup(false); }}>Entra con codice</button></div>
    </div>
    {showGroup && <form className="finance-inline-panel" onSubmit={createSharedGroup}><h2>Crea un bilancio condiviso</h2><p>Invita familiari o coinquilini: ogni persona entra con il proprio account.</p><div className="finance-form-grid"><label>Nome del gruppo<input value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="Es. Casa Rossi" minLength={2} maxLength={60} required /></label><label>Il tuo nome nel gruppo<input value={memberName} onChange={e => setMemberName(e.target.value)} placeholder="Es. Samuele" minLength={2} required /></label></div><button className="finance-primary" disabled={busy}>Crea bilancio</button></form>}
    {showJoin && <form className="finance-inline-panel" onSubmit={joinSharedGroup}><h2>Entra in un bilancio</h2><p>Inserisci il codice invito ricevuto e il nome che vedranno gli altri membri.</p><div className="finance-form-grid"><label>Codice invito<input value={inviteCode} onChange={e => setInviteCode(e.target.value)} placeholder="Incolla il codice completo" required /></label><label>Il tuo nome nel gruppo<input value={memberName} onChange={e => setMemberName(e.target.value)} placeholder="Es. Samuele" minLength={2} required /></label></div><button className="finance-primary" disabled={busy}>Entra nel bilancio</button></form>}
    {inviteCode && !showJoin && <div className="finance-invite"><div><b>Codice invito del tuo gruppo</b><span>Condividilo solo con le persone che vuoi aggiungere.</span><code>{inviteCode}</code></div><button onClick={() => navigator.clipboard?.writeText(inviteCode)}>Copia codice</button></div>}
    {error && <div className="finance-alert finance-alert-error">{error}</div>}{notice && <div className="finance-alert">{notice}</div>}
    <nav className="finance-tabs" aria-label="Sezioni finanze">{tabs.map(item => <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)}>{item.label}</button>)}</nav>
    {loading && <div className="finance-loading">Aggiornamento dei dati…</div>}
    {!selected ? <div className="finance-empty"><h2>Preparo il tuo bilancio</h2><p>Il tuo spazio finanziario personale sarà pronto tra pochi secondi.</p></div> : <>
      {tab === "overview" && <div className="finance-view">
        <div className="finance-overview-top"><div><span>DISPONIBILITÀ ATTUALE</span><strong>{money(balance)}</strong><small>Saldo iniziale + entrate − uscite registrate</small></div><div className="finance-month-chip">{monthLabel}</div></div>
        <div className="finance-stat-grid"><article><span>Entrate del mese</span><b className="positive">{money(monthIncome)}</b></article><article><span>Uscite del mese</span><b>{money(monthExpenses)}</b></article><article><span>Risultato del mese</span><b className={monthIncome - monthExpenses >= 0 ? "positive" : "negative"}>{money(monthIncome - monthExpenses)}</b></article></div>
        <div className="finance-content-grid"><article className="finance-card"><div className="finance-card-head"><div><span>ANDAMENTO</span><h2>Budget mensile</h2></div><button onClick={() => setTab("budget")}>Gestisci ↗</button></div>{currentBudget ? <><div className="finance-budget-values"><b>{money(monthExpenses)}</b><span>di {money(Number(currentBudget.limit_amount))}</span></div><div className="finance-progress"><i style={{ width: budgetPercent + "%" }} /></div><p>{budgetPercent >= 100 ? "Hai raggiunto o superato il limite impostato." : "Ti restano " + money(Math.max(0, Number(currentBudget.limit_amount) - monthExpenses)) + " nel budget di questo mese."}</p></> : <div className="finance-empty-small"><p>Non hai ancora impostato un budget mensile.</p><button onClick={() => setTab("budget")}>Imposta il budget</button></div>}</article>
        <article className="finance-card"><div className="finance-card-head"><div><span>ULTIMI MOVIMENTI</span><h2>Attività recente</h2></div><button onClick={() => setTab("movements")}>Tutti ↗</button></div>{transactions.slice(0, 5).length ? transactions.slice(0, 5).map(item => <div className="finance-activity" key={item.id}><span className={item.transaction_type === "income" ? "income-dot" : "expense-dot"}>{item.transaction_type === "income" ? "↙" : "↗"}</span><div><b>{item.description}</b><small>{item.category} · {new Date(item.occurred_on + "T12:00:00").toLocaleDateString("it-IT")}</small></div><strong className={item.transaction_type === "income" ? "positive" : ""}>{item.transaction_type === "income" ? "+" : "−"}{money(Number(item.amount))}</strong></div>) : <div className="finance-empty-small"><p>Non hai ancora registrato movimenti.</p><button onClick={() => setTab("movements")}>Aggiungi il primo</button></div>}</article></div>
        <div className="finance-bottom-grid"><article className="finance-card"><div className="finance-card-head"><div><span>OBIETTIVI</span><h2>I tuoi risparmi</h2></div><button onClick={() => setTab("goals")}>Apri ↗</button></div>{goals.filter(item => item.status !== "paused").slice(0, 3).map(goal => <div className="finance-goal-mini" key={goal.id}><div><b>{goal.title}</b><span>{money(Number(goal.saved_amount))} / {money(Number(goal.target_amount))}</span></div><div className="finance-progress"><i style={{ width: Math.min(100, Number(goal.saved_amount) / Number(goal.target_amount) * 100) + "%" }} /></div></div>)}{!goals.length && <p className="finance-muted">Crea un obiettivo per tenere traccia dei tuoi risparmi.</p>}</article><article className="finance-card"><div className="finance-card-head"><div><span>PROSSIME SCADENZE</span><h2>Ricorrenze</h2></div><button onClick={() => setTab("recurring")}>Apri ↗</button></div>{recurring.filter(item => item.active).slice(0, 3).map(item => <div className="finance-due" key={item.id}><div><b>{item.description}</b><small>{new Date(item.next_due_on + "T12:00:00").toLocaleDateString("it-IT")}</small></div><strong>{money(Number(item.amount))}</strong></div>)}{!recurring.some(item => item.active) && <p className="finance-muted">Nessuna scadenza programmata.</p>}</article></div>
      </div>}
      {tab === "movements" && <div className="finance-view finance-content-grid">
        <form className="finance-card finance-form-card" onSubmit={saveTransaction}><div className="finance-card-head"><div><span>REGISTRAZIONE</span><h2>{editingId ? "Modifica movimento" : "Nuovo movimento"}</h2></div></div><div className="finance-switch"><button type="button" className={transactionType === "expense" ? "active expense" : ""} onClick={() => setTransactionType("expense")}>Uscita</button><button type="button" className={transactionType === "income" ? "active income" : ""} onClick={() => setTransactionType("income")}>Entrata</button></div><label>Importo (€)<input inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0,00" required /></label><label>Descrizione<input value={description} onChange={e => setDescription(e.target.value)} placeholder="Es. Spesa supermercato" required maxLength={160} /></label><div className="finance-form-grid"><label>Categoria<select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(item => <option key={item}>{item}</option>)}</select></label><label>Data<input type="date" value={occurredOn} onChange={e => setOccurredOn(e.target.value)} required /></label></div><label>Note (facoltative)<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} maxLength={500} placeholder="Aggiungi un dettaglio…" /></label><button className="finance-primary" disabled={busy}>{busy ? "Salvataggio…" : editingId ? "Salva modifiche" : "Registra movimento"}</button>{editingId && <button type="button" className="finance-link-button" onClick={() => { setEditingId(""); setAmount(""); setDescription(""); setNotes(""); }}>Annulla modifica</button>}</form>
        <article className="finance-card"><div className="finance-card-head"><div><span>STORICO</span><h2>Movimenti recenti</h2></div><span className="finance-count">{transactions.length}</span></div>{transactions.length ? <div className="finance-transaction-list">{transactions.map(item => <div className="finance-transaction" key={item.id}><div className={item.transaction_type === "income" ? "income-dot" : "expense-dot"}>{item.transaction_type === "income" ? "↙" : "↗"}</div><div className="finance-transaction-main"><b>{item.description}</b><span>{item.category} · {new Date(item.occurred_on + "T12:00:00").toLocaleDateString("it-IT")}</span></div><strong className={item.transaction_type === "income" ? "positive" : ""}>{item.transaction_type === "income" ? "+" : "−"}{money(Number(item.amount))}</strong><button aria-label="Modifica movimento" onClick={() => editTransaction(item)}>✎</button><button aria-label="Elimina movimento" onClick={() => deleteTransaction(item.id)}>×</button></div>)}</div> : <div className="finance-empty-small"><p>Il tuo storico è ancora vuoto.</p></div>}</article>
      </div>}
      {tab === "budget" && <div className="finance-view finance-content-grid"><form className="finance-card finance-form-card" onSubmit={saveBudget}><div className="finance-card-head"><div><span>PIANIFICAZIONE</span><h2>Budget del mese</h2></div></div><p>Imposta un limite complessivo per le uscite di {monthLabel}.</p><label>Limite mensile (€)<input inputMode="decimal" value={budgetAmount || (currentBudget ? String(currentBudget.limit_amount) : "")} onChange={e => setBudgetAmount(e.target.value)} placeholder="Es. 900" required /></label><button className="finance-primary" disabled={busy}>{currentBudget ? "Aggiorna budget" : "Crea budget"}</button></form><article className="finance-card"><div className="finance-card-head"><div><span>CONTROLLO SPESE</span><h2>Situazione del mese</h2></div></div>{currentBudget ? <><div className="finance-budget-values"><b>{money(monthExpenses)}</b><span>spesi su {money(Number(currentBudget.limit_amount))}</span></div><div className="finance-progress finance-progress-large"><i style={{ width: budgetPercent + "%" }} /></div><div className="finance-stat-grid"><article><span>Disponibile</span><b className="positive">{money(Math.max(0, Number(currentBudget.limit_amount) - monthExpenses))}</b></article><article><span>Utilizzato</span><b>{budgetPercent}%</b></article></div></> : <p className="finance-muted">Imposta il limite per iniziare a monitorare le spese.</p>}</article></div>}
      {tab === "analysis" && <div className="finance-view"><div className="finance-stat-grid"><article><span>Entrate registrate</span><b className="positive">{money(totalIncome)}</b></article><article><span>Uscite registrate</span><b>{money(totalExpenses)}</b></article><article><span>Saldo complessivo</span><b className={balance >= 0 ? "positive" : "negative"}>{money(balance)}</b></article></div><article className="finance-card finance-analysis-card"><div className="finance-card-head"><div><span>ANALISI PER CATEGORIA</span><h2>Dove vanno i tuoi soldi</h2></div><span className="finance-month-chip">{monthLabel}</span></div>{categoryTotals.length ? categoryTotals.map(([name, value]) => <div className="finance-category-row" key={name}><div><b>{name}</b><span>{money(value)}</span></div><div className="finance-progress"><i style={{ width: Math.max(4, value / categoryTotals[0][1] * 100) + "%" }} /></div></div>) : <p className="finance-muted">Registra alcune uscite per vedere la distribuzione delle spese.</p>}</article></div>}
      {tab === "goals" && <div className="finance-view finance-content-grid"><form className="finance-card finance-form-card" onSubmit={createGoal}><div className="finance-card-head"><div><span>PIANO DI RISPARMIO</span><h2>Nuovo obiettivo</h2></div></div><label>Per cosa vuoi risparmiare?<input value={goalTitle} onChange={e => setGoalTitle(e.target.value)} placeholder="Es. Vacanza estiva" minLength={2} required /></label><label>Importo da raggiungere (€)<input inputMode="decimal" value={goalTarget} onChange={e => setGoalTarget(e.target.value)} placeholder="1.000" required /></label><label>Entro quando? (facoltativo)<input type="date" value={goalDate} onChange={e => setGoalDate(e.target.value)} /></label><button className="finance-primary" disabled={busy}>Crea obiettivo</button></form><article className="finance-card"><div className="finance-card-head"><div><span>I TUOI TRAGUARDI</span><h2>Obiettivi di risparmio</h2></div></div>{goals.length ? goals.map(goal => <div className="finance-goal" key={goal.id}><div className="finance-goal-head"><div><b>{goal.title}</b><small>{goal.target_date ? "Entro il " + new Date(goal.target_date + "T12:00:00").toLocaleDateString("it-IT") : "Senza scadenza"}</small></div><button onClick={() => api("samuel_finance_goals?id=eq." + goal.id, session, { method: "DELETE" }).then(() => selected && loadLedger(session, selected.id)).catch(e => setError(e.message))}>×</button></div><div className="finance-budget-values"><b>{money(Number(goal.saved_amount))}</b><span>di {money(Number(goal.target_amount))}</span></div><div className="finance-progress"><i style={{ width: Math.min(100, Number(goal.saved_amount) / Number(goal.target_amount) * 100) + "%" }} /></div><div className="finance-goal-add"><input inputMode="decimal" value={goalContribution} onChange={e => setGoalContribution(e.target.value)} placeholder="Aggiungi €" /><button onClick={() => contributeGoal(goal)} disabled={busy}>Aggiungi risparmio</button></div></div>) : <p className="finance-muted">Non hai ancora creato obiettivi.</p>}</article></div>}
      {tab === "recurring" && <div className="finance-view finance-content-grid"><form className="finance-card finance-form-card" onSubmit={createRecurring}><div className="finance-card-head"><div><span>SCADENZE PROGRAMMATE</span><h2>Nuova ricorrenza</h2></div></div><div className="finance-switch"><button type="button" className={recType === "expense" ? "active expense" : ""} onClick={() => setRecType("expense")}>Uscita</button><button type="button" className={recType === "income" ? "active income" : ""} onClick={() => setRecType("income")}>Entrata</button></div><label>Descrizione<input value={recDescription} onChange={e => setRecDescription(e.target.value)} placeholder="Es. Affitto" required /></label><label>Importo (€)<input inputMode="decimal" value={recAmount} onChange={e => setRecAmount(e.target.value)} placeholder="0,00" required /></label><div className="finance-form-grid"><label>Categoria<select value={recCategory} onChange={e => setRecCategory(e.target.value)}>{categories.map(item => <option key={item}>{item}</option>)}</select></label><label>Frequenza<select value={recFrequency} onChange={e => setRecFrequency(e.target.value as any)}><option value="weekly">Ogni settimana</option><option value="monthly">Ogni mese</option><option value="yearly">Ogni anno</option></select></label></div><label>Prossima scadenza<input type="date" value={recDate} onChange={e => setRecDate(e.target.value)} required /></label><button className="finance-primary" disabled={busy}>Aggiungi ricorrenza</button></form><article className="finance-card"><div className="finance-card-head"><div><span>CALENDARIO FINANZIARIO</span><h2>Entrate e uscite ricorrenti</h2></div></div>{recurring.length ? recurring.map(item => <div className="finance-recurring" key={item.id}><div><b>{item.description}</b><small>{item.category} · {item.frequency === "weekly" ? "Settimanale" : item.frequency === "monthly" ? "Mensile" : "Annuale"} · {new Date(item.next_due_on + "T12:00:00").toLocaleDateString("it-IT")}</small><strong className={item.transaction_type === "income" ? "positive" : ""}>{item.transaction_type === "income" ? "+" : "−"}{money(Number(item.amount))}</strong></div><div className="finance-recurring-actions"><button onClick={() => recordRecurring(item)} disabled={busy || !item.active}>Registra movimento</button><button onClick={() => toggleRecurring(item)}>{item.active ? "Pausa" : "Riattiva"}</button></div></div>) : <p className="finance-muted">Aggiungi affitto, bollette, abbonamenti o entrate ricorrenti.</p>}</article></div>}
    </>}
    <footer className="finance-footer"><span>Samuel Finance</span><span>I dati inseriti sono privati e accessibili solo ai membri autorizzati del bilancio.</span><button onClick={signOut}>Esci dall'account</button></footer>
  </section>;
}
