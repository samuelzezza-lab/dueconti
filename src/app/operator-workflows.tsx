"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { getOperatorSupabase } from "@/lib/operator/supabase";

type SupabaseClient = ReturnType<typeof getOperatorSupabase>;
type Department = "Clinic Ops" | "Incasso" | "Buyer";
type ClinicCheck = { id:string; title:string; area:string; due_date:string|null; status:"todo"|"in_progress"|"done"|"blocked"; notes:string };
type Receivable = { id:string; customer_name:string; invoice_number:string; issue_date:string; due_date:string; amount_cents:number; status:"open"|"paid"|"disputed"|"cancelled"; paid_at:string|null; notes:string };
type PurchaseRequest = { id:string; title:string; description:string; needed_by:string|null; status:"draft"|"collecting_quotes"|"review"|"approved"|"rejected"|"cancelled" };
type PurchaseQuote = { id:string; request_id:string; supplier_name:string; amount_cents:number; delivery_days:number|null; valid_until:string|null; notes:string };
const euro=(cents:number)=>new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(cents/100);
const date=(value:string|null|undefined)=>value?new Date(value+"T00:00:00").toLocaleDateString("it-IT"):"—";
const moneyToCents=(value:string)=>parseCsvMoney(value);
function parseCsvDate(value:string):string|null{
 const v=value.trim();
 if(/^\\d{4}-\\d{2}-\\d{2}$/.test(v)){
  const [y,m,day]=v.split("-").map(Number);
  const d=new Date(y,m-1,day);
  return d.getFullYear()===y&&d.getMonth()+1===m&&d.getDate()===day?v:null;
 }
 const match=v.match(/^(\d{1,2})[\/. -](\d{1,2})[\/. -](\d{4})$/);
 if(!match)return null;
 const day=match[1].padStart(2,"0"),month=match[2].padStart(2,"0"),year=match[3];
 const iso=year+"-"+month+"-"+day;
 const d=new Date(Number(year),Number(month)-1,Number(day));
 return d.getFullYear()===Number(year)&&d.getMonth()+1===Number(month)&&d.getDate()===Number(day)?iso:null;
}
function parseCsvMoney(value:string):number{
 let v=value.trim().replace(/[€\s]/g,"").replace(/−/g,"-");
 if(v.includes(",")&&v.includes(".")){
  if(v.lastIndexOf(",")>v.lastIndexOf("."))v=v.replace(/\./g,"").replace(",",".");
  else v=v.replace(/,/g,"");
 }else if(v.includes(","))v=v.replace(",",".");
 const n=Number(v);
 return Number.isFinite(n)?Math.round(n*100):0;
}
function parseCsvRows(text:string):string[][]{
 const clean=text.replace(/^\uFEFF/,"");
 const sample=clean.split(/\r?\n/,1)[0]||"";
 const delimiter=[";",",","\t"].sort((a,b)=>sample.split(b).length-sample.split(a).length)[0];
 const rows:string[][]=[];let row:string[]=[];let cell="";let quoted=false;
 for(let i=0;i<clean.length;i++){
  const ch=clean[i];
  if(ch==='"'){
   if(quoted&&clean[i+1]==='"'){cell+='"';i++;}
   else quoted=!quoted;
  }else if(ch===delimiter&&!quoted){row.push(cell.trim());cell="";}
  else if((ch==="\n"||ch==="\r")&&!quoted){
   if(ch==="\r"&&clean[i+1]==="\n")i++;
   row.push(cell.trim());cell="";
   if(row.some(x=>x!==""))rows.push(row);
   row=[];
  }else cell+=ch;
 }
 if(quoted)throw new Error("CSV non valido: controlla le virgolette.");
 row.push(cell.trim());if(row.some(x=>x!==""))rows.push(row);
 return rows;
}
function friendlyError(error:unknown,fallback:string):string{
 const message=error instanceof Error?error.message:String(error||"");
 if(/duplicate key|unique constraint/i.test(message))return "Questa fattura o questo elemento risulta già registrato. Controlla i dati e riprova.";
 if(/row-level security|permission denied|not allowed/i.test(message))return "Non hai i permessi necessari per questa operazione nel workspace.";
 if(/invalid input syntax|check constraint|date.*field/i.test(message))return "Controlla il formato delle date e degli importi inseriti.";
 if(/failed to fetch|network|fetch error/i.test(message))return "Connessione non disponibile. Controlla la rete e riprova.";
 return fallback;
}
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};

export default function OperatorWorkflows({supabase,workspaceId,userId,active}:{supabase:SupabaseClient;workspaceId:string;userId:string;active:Department}){
 const [checks,setChecks]=useState<ClinicCheck[]>([]);
 const [receivables,setReceivables]=useState<Receivable[]>([]);
 const [requests,setRequests]=useState<PurchaseRequest[]>([]);
 const [quotes,setQuotes]=useState<PurchaseQuote[]>([]);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [notice,setNotice]=useState("");
 const [showForm,setShowForm]=useState(false);
 const [showQuoteFor,setShowQuoteFor]=useState<string|null>(null);
 const [editingClinicId,setEditingClinicId]=useState<string|null>(null);
 const [editingReceivableId,setEditingReceivableId]=useState<string|null>(null);
 const [editingRequestId,setEditingRequestId]=useState<string|null>(null);
 const [editingQuoteId,setEditingQuoteId]=useState<string|null>(null);
 const [csvPreview,setCsvPreview]=useState<Array<{customer_name:string;invoice_number:string;issue_date:string;due_date:string;amount_cents:number;notes:string}>>([]);
 const [csvFileName,setCsvFileName]=useState("");
 const [query,setQuery]=useState("");
 const [clinicTitle,setClinicTitle]=useState("");
 const [clinicArea,setClinicArea]=useState("Amministrazione");
 const [clinicDue,setClinicDue]=useState("");
 const [clinicNotes,setClinicNotes]=useState("");
 const [customer,setCustomer]=useState("");
 const [invoice,setInvoice]=useState("");
 const [issueDate,setIssueDate]=useState(today());
 const [dueDate,setDueDate]=useState(today());
 const [amount,setAmount]=useState("");
 const [invoiceNotes,setInvoiceNotes]=useState("");
 const [requestTitle,setRequestTitle]=useState("");
 const [requestDescription,setRequestDescription]=useState("");
 const [neededBy,setNeededBy]=useState("");
 const [quoteSupplier,setQuoteSupplier]=useState("");
 const [quoteAmount,setQuoteAmount]=useState("");
 const [quoteDelivery,setQuoteDelivery]=useState("");
 const [quoteValid,setQuoteValid]=useState("");
 const [quoteNotes,setQuoteNotes]=useState("");

 const load=useCallback(async()=>{
  setLoading(true);setNotice("");
  try{
   if(active==="Clinic Ops"){
    const r=await supabase.from("operator_clinic_checks").select("id,title,area,due_date,status,notes").eq("workspace_id",workspaceId).order("due_date",{ascending:true,nullsFirst:false}).limit(250);
    if(r.error)throw r.error;setChecks((r.data||[]) as ClinicCheck[]);
   }else if(active==="Incasso"){
    const r=await supabase.from("operator_receivables").select("id,customer_name,invoice_number,issue_date,due_date,amount_cents,status,paid_at,notes").eq("workspace_id",workspaceId).order("due_date",{ascending:true}).limit(500);
    if(r.error)throw r.error;setReceivables((r.data||[]) as Receivable[]);
   }else{
    const [a,b]=await Promise.all([
     supabase.from("operator_purchase_requests").select("id,title,description,needed_by,status").eq("workspace_id",workspaceId).order("created_at",{ascending:false}).limit(250),
     supabase.from("operator_purchase_quotes").select("id,request_id,supplier_name,amount_cents,delivery_days,valid_until,notes").eq("workspace_id",workspaceId).order("amount_cents",{ascending:true}).limit(1000)
    ]);
    if(a.error)throw a.error;if(b.error)throw b.error;
    setRequests((a.data||[]) as PurchaseRequest[]);setQuotes((b.data||[]) as PurchaseQuote[]);
   }
  }catch(e){setNotice(friendlyError(e,"Non è stato possibile caricare i dati."))}
  finally{setLoading(false)}
 },[active,supabase,workspaceId]);
 useEffect(()=>{void load()},[load]);
 const filteredChecks=useMemo(()=>checks.filter(x=>(x.title+" "+x.area+" "+x.notes).toLowerCase().includes(query.toLowerCase())),[checks,query]);
 const filteredReceivables=useMemo(()=>receivables.filter(x=>(x.customer_name+" "+x.invoice_number).toLowerCase().includes(query.toLowerCase())),[receivables,query]);
 const filteredRequests=useMemo(()=>requests.filter(x=>(x.title+" "+x.description).toLowerCase().includes(query.toLowerCase())),[requests,query]);
 const openReceivables=receivables.filter(x=>x.status==="open");
 const overdue=receivables.filter(x=>x.status==="open"&&x.due_date<today());
 const outstanding=openReceivables.reduce((sum,x)=>sum+Number(x.amount_cents),0);
 const totalQuotes=quotes.length;
 function downloadCsvTemplate(){
  const csv="\\uFEFFcliente;numero_fattura;data_emissione;scadenza;importo;note\\r\\nStudio Demo;FT-2026-001;01/01/2026;31/01/2026;1250,00;Esempio da sostituire\\r\\n";
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));
  const link=document.createElement("a");link.href=url;link.download="modello-incassi-operator.csv";document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);
 }
 async function readCsv(file:File){
  setNotice("");setCsvPreview([]);setCsvFileName("");
  if(file.size>2*1024*1024){setNotice("Il file supera il limite di 2 MB.");return;}
  try{
   const rows=parseCsvRows(await file.text());if(rows.length<2)throw new Error("Il CSV non contiene righe da importare.");
   if(rows.length>501)throw new Error("Puoi importare al massimo 500 fatture per volta.");
   const headers=rows[0].map(x=>x.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,""));
   const find=(...names:string[])=>headers.findIndex(h=>names.includes(h));
   const ix={customer:find("cliente","debitore","customer"),invoice:find("numero_fattura","numero","fattura","invoice_number"),issue:find("data_emissione","emissione","issue_date"),due:find("scadenza","data_scadenza","due_date"),amount:find("importo","totale","amount"),notes:find("note","notes")};
   if(Object.values(ix).slice(0,5).some(i=>i<0))throw new Error("Intestazioni non riconosciute. Servono: cliente, numero_fattura, data_emissione, scadenza, importo.");
   const parsed=rows.slice(1).map((r,index)=>{
    const get=(i:number)=>i<0?"":(r[i]||"").trim();const issue=parseCsvDate(get(ix.issue));const due=parseCsvDate(get(ix.due));const amountCents=parseCsvMoney(get(ix.amount));const customerName=get(ix.customer);const invoiceNo=get(ix.invoice);
    if(customerName.length<2||customerName.length>160||!invoiceNo||invoiceNo.length>80||!issue||!due||due<issue||amountCents<=0||amountCents>999999999999||get(ix.notes).length>4000)throw new Error("Riga "+(index+2)+": controlla lunghezze, cliente, numero, date, importo e note.");
    return {customer_name:customerName,invoice_number:invoiceNo,issue_date:issue,due_date:due,amount_cents:amountCents,notes:get(ix.notes)};
   });
   const seen=new Set<string>();for(const row of parsed){const key=(row.customer_name+"|"+row.invoice_number).toLocaleLowerCase("it-IT");if(seen.has(key))throw new Error("Il file contiene una fattura duplicata: "+row.invoice_number);seen.add(key);}
   const existing=new Set(receivables.map(x=>(x.customer_name+"|"+x.invoice_number).toLocaleLowerCase("it-IT")));
   const duplicate=parsed.find(x=>existing.has((x.customer_name+"|"+x.invoice_number).toLocaleLowerCase("it-IT")));
   if(duplicate)throw new Error("La fattura "+duplicate.invoice_number+" risulta già presente nel workspace.");
   setCsvPreview(parsed);setCsvFileName(file.name);setNotice(parsed.length+" righe validate. Controlla l'anteprima prima di importare.");
  }catch(e){setNotice(friendlyError(e,"CSV non valido."));}
 }
 async function importCsv(){
  if(!csvPreview.length)return;setSaving(true);
  try{const rows=csvPreview.map(x=>({...x,workspace_id:workspaceId,created_by:userId,status:"open"}));const r=await supabase.from("operator_receivables").insert(rows).select("id,customer_name,invoice_number,issue_date,due_date,amount_cents,status,paid_at,notes");if(r.error)throw r.error;setReceivables(v=>[...v,...(r.data||[]) as Receivable[]].sort((a,b)=>a.due_date.localeCompare(b.due_date)));setNotice("Importate "+csvPreview.length+" fatture. Nessun pagamento o sollecito è stato eseguito.");setCsvPreview([]);setCsvFileName("");}
  catch(e){setNotice(friendlyError(e,"Importazione non riuscita."));}finally{setSaving(false)}
 }
 function toggleForm(){
  if(showForm){setShowForm(false);return;}
  setEditingClinicId(null);setEditingReceivableId(null);setEditingRequestId(null);
  setClinicTitle("");setClinicArea("Amministrazione");setClinicDue("");setClinicNotes("");
  setCustomer("");setInvoice("");setIssueDate(today());setDueDate(today());setAmount("");setInvoiceNotes("");
  setRequestTitle("");setRequestDescription("");setNeededBy("");setShowForm(true);
 }
 async function saveClinic(){
  if(clinicTitle.trim().length<2)return;setSaving(true);
  try{const payload={title:clinicTitle.trim(),area:clinicArea,due_date:clinicDue||null,notes:clinicNotes.trim(),updated_at:new Date().toISOString()};const r=editingClinicId?await supabase.from("operator_clinic_checks").update(payload).eq("id",editingClinicId).eq("workspace_id",workspaceId).select("id,title,area,due_date,status,notes").single():await supabase.from("operator_clinic_checks").insert({...payload,workspace_id:workspaceId,created_by:userId,status:"todo"}).select("id,title,area,due_date,status,notes").single();if(r.error)throw r.error;setChecks(v=>(editingClinicId?v.map(x=>x.id===editingClinicId?r.data as ClinicCheck:x):[...v,r.data as ClinicCheck]).sort((a,b)=>(a.due_date||"9999").localeCompare(b.due_date||"9999")));setClinicTitle("");setClinicArea("Amministrazione");setClinicNotes("");setClinicDue("");setEditingClinicId(null);setShowForm(false);setNotice(editingClinicId?"Checklist aggiornata.":"Checklist aggiunta e salvata.");}
  catch(e){setNotice(friendlyError(e,"Salvataggio non riuscito."))}finally{setSaving(false)}
 }
 async function setCheckStatus(row:ClinicCheck,status:ClinicCheck["status"]){
  setSaving(true);try{const r=await supabase.from("operator_clinic_checks").update({status,updated_at:new Date().toISOString()}).eq("id",row.id).eq("workspace_id",workspaceId).select("id").single();if(r.error)throw r.error;setChecks(v=>v.map(x=>x.id===row.id?{...x,status}:x));}
  catch(e){setNotice(friendlyError(e,"Aggiornamento non riuscito."))}finally{setSaving(false)}
 }
 async function saveReceivable(){
  const cents=moneyToCents(amount);
  if(customer.trim().length<2||!invoice.trim()||!Number.isFinite(cents)||cents<=0||!issueDate||!dueDate||dueDate<issueDate)return;
  setSaving(true);
  try{const payload={customer_name:customer.trim(),invoice_number:invoice.trim(),issue_date:issueDate,due_date:dueDate,amount_cents:cents,notes:invoiceNotes.trim(),updated_at:new Date().toISOString()};const r=editingReceivableId?await supabase.from("operator_receivables").update(payload).eq("id",editingReceivableId).eq("workspace_id",workspaceId).select("id,customer_name,invoice_number,issue_date,due_date,amount_cents,status,paid_at,notes").single():await supabase.from("operator_receivables").insert({...payload,workspace_id:workspaceId,created_by:userId,status:"open"}).select("id,customer_name,invoice_number,issue_date,due_date,amount_cents,status,paid_at,notes").single();if(r.error)throw r.error;setReceivables(v=>(editingReceivableId?v.map(x=>x.id===editingReceivableId?r.data as Receivable:x):[...v,r.data as Receivable]).sort((a,b)=>a.due_date.localeCompare(b.due_date)));setCustomer("");setInvoice("");setIssueDate(today());setDueDate(today());setAmount("");setInvoiceNotes("");setEditingReceivableId(null);setShowForm(false);setNotice(editingReceivableId?"Fattura aggiornata.":"Partita inserita. Nessun pagamento o sollecito è stato eseguito.");}
  catch(e){setNotice(friendlyError(e,"Salvataggio non riuscito."))}finally{setSaving(false)}
 }
 async function setReceivableStatus(row:Receivable,status:Receivable["status"]){
  setSaving(true);try{const r=await supabase.from("operator_receivables").update({status,paid_at:status==="paid"?today():null,updated_at:new Date().toISOString()}).eq("id",row.id).eq("workspace_id",workspaceId).select("id").single();if(r.error)throw r.error;setReceivables(v=>v.map(x=>x.id===row.id?{...x,status,paid_at:status==="paid"?today():null}:x));}
  catch(e){setNotice(friendlyError(e,"Aggiornamento non riuscito."))}finally{setSaving(false)}
 }
 async function saveRequest(){
  if(requestTitle.trim().length<2)return;setSaving(true);
  try{const payload={title:requestTitle.trim(),description:requestDescription.trim(),needed_by:neededBy||null,updated_at:new Date().toISOString()};const r=editingRequestId?await supabase.from("operator_purchase_requests").update(payload).eq("id",editingRequestId).eq("workspace_id",workspaceId).select("id,title,description,needed_by,status").single():await supabase.from("operator_purchase_requests").insert({...payload,workspace_id:workspaceId,created_by:userId,status:"collecting_quotes"}).select("id,title,description,needed_by,status").single();if(r.error)throw r.error;setRequests(v=>editingRequestId?v.map(x=>x.id===editingRequestId?r.data as PurchaseRequest:x):[r.data as PurchaseRequest,...v]);setRequestTitle("");setRequestDescription("");setNeededBy("");setEditingRequestId(null);setShowForm(false);setNotice(editingRequestId?"Richiesta aggiornata.":"Richiesta acquisto creata. Nessun ordine è stato emesso.");}
  catch(e){setNotice(friendlyError(e,"Salvataggio non riuscito."))}finally{setSaving(false)}
 }
 async function saveQuote(){
  if(!showQuoteFor||quoteSupplier.trim().length<2)return;const cents=moneyToCents(quoteAmount);if(!Number.isFinite(cents)||cents<=0)return;setSaving(true);
  try{const payload={supplier_name:quoteSupplier.trim(),amount_cents:cents,delivery_days:quoteDelivery?Number(quoteDelivery):null,valid_until:quoteValid||null,notes:quoteNotes.trim()};const r=editingQuoteId?await supabase.from("operator_purchase_quotes").update(payload).eq("id",editingQuoteId).eq("workspace_id",workspaceId).select("id,request_id,supplier_name,amount_cents,delivery_days,valid_until,notes").single():await supabase.from("operator_purchase_quotes").insert({...payload,workspace_id:workspaceId,request_id:showQuoteFor,created_by:userId}).select("id,request_id,supplier_name,amount_cents,delivery_days,valid_until,notes").single();if(r.error)throw r.error;setQuotes(v=>(editingQuoteId?v.map(x=>x.id===editingQuoteId?r.data as PurchaseQuote:x):[...v,r.data as PurchaseQuote]).sort((a,b)=>a.amount_cents-b.amount_cents));setQuoteSupplier("");setQuoteAmount("");setQuoteDelivery("");setQuoteValid("");setQuoteNotes("");setEditingQuoteId(null);setShowQuoteFor(null);setNotice(editingQuoteId?"Preventivo aggiornato.":"Preventivo registrato e aggiunto al confronto.");}
  catch(e){setNotice(friendlyError(e,"Salvataggio preventivo non riuscito."))}finally{setSaving(false)}
 }
 async function updateRequest(row:PurchaseRequest,status:PurchaseRequest["status"]){
  setSaving(true);try{const r=await supabase.from("operator_purchase_requests").update({status,updated_at:new Date().toISOString()}).eq("id",row.id).eq("workspace_id",workspaceId).select("id").single();if(r.error)throw r.error;setRequests(v=>v.map(x=>x.id===row.id?{...x,status}:x));}
  catch(e){setNotice(friendlyError(e,"Aggiornamento non riuscito."))}finally{setSaving(false)}
 }
 const euroInput=(label:string,value:string,set:(v:string)=>void)=><label className="ow-field">{label}<span><b>€</b><input inputMode="decimal" value={value} onChange={e=>set(e.target.value)} placeholder="0,00"/></span></label>;
 return <section className="ow-module">
  <div className="ow-heading"><div><div className="ow-kicker">STRUMENTO OPERATIVO</div><h2>{active==="Clinic Ops"?"Checklist di reparto":active==="Incasso"?"Scadenzario incassi":"Richieste e preventivi"}</h2><p>{active==="Clinic Ops"?"Verifica attività amministrative e documentali, senza inserire dati clinici o identificativi dei pazienti.":active==="Incasso"?"Registra manualmente le fatture da monitorare. Non collega banche e non esegue pagamenti.":"Raccogli richieste e confronta preventivi. La piattaforma non invia ordini ai fornitori."}</p></div><button className="ow-primary" onClick={toggleForm}>{showForm?"Chiudi":"＋ "+(active==="Clinic Ops"?"Nuova voce":active==="Incasso"?"Registra fattura":"Nuova richiesta")}</button></div>
  {notice&&<div className="ow-notice" role="status">{notice}<button onClick={()=>setNotice("")}>×</button></div>}
  {active==="Incasso"&&<div className="ow-stats"><article><small>DA INCASSARE</small><b>{euro(outstanding)}</b></article><article><small>SCADUTE</small><b>{overdue.length}</b></article><article><small>REGISTRAZIONI</small><b>{receivables.length}</b></article></div>}
  {active==="Buyer"&&<div className="ow-stats"><article><small>RICHIESTE</small><b>{requests.length}</b></article><article><small>PREVENTIVI RACCOLTI</small><b>{totalQuotes}</b></article><article><small>DA VALUTARE</small><b>{requests.filter(x=>x.status==="review"||x.status==="collecting_quotes").length}</b></article></div>}
  <div className="ow-toolbar"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cerca in questo reparto…"/>{active==="Incasso"&&<><button type="button" onClick={downloadCsvTemplate}>Modello CSV</button><label className="ow-import-label">Importa CSV<input type="file" accept=".csv,text/csv" onChange={e=>{const file=e.target.files?.[0];if(file)void readCsv(file);e.currentTarget.value="";}}/></label></>}<button onClick={()=>void load()} disabled={loading||saving}>Aggiorna</button></div>{active==="Incasso"&&<p className="ow-csv-hint">Scarica il modello CSV, compila le colonne cliente; numero_fattura; data_emissione; scadenza; importo; note e ricaricalo. Date GG/MM/AAAA o AAAA-MM-GG; massimo 500 fatture per file.</p>}{csvPreview.length>0&&<div className="ow-csv-preview"><div><b>Anteprima importazione</b><span>{csvFileName} · {csvPreview.length} fatture validate</span></div><div className="ow-csv-sample">{csvPreview.slice(0,4).map((x,i)=><span key={i}>{x.customer_name} · {x.invoice_number} · {euro(x.amount_cents)}</span>)}</div><div className="ow-actions"><button onClick={()=>{setCsvPreview([]);setCsvFileName("");}}>Annulla</button><button className="ow-primary" disabled={saving} onClick={()=>void importCsv()}>{saving?"Importazione…":"Importa "+csvPreview.length+" fatture"}</button></div></div>}
  {loading?<div className="ow-empty">Caricamento dati…</div>:active==="Clinic Ops"?<div className="ow-list">{filteredChecks.length===0?<div className="ow-empty"><b>Nessuna voce in checklist</b><span>Aggiungi il primo controllo amministrativo o organizzativo.</span></div>:filteredChecks.map(row=><article className="ow-row" key={row.id}><div className="ow-row-main"><b>{row.title}</b><small>{row.area} · Scadenza {date(row.due_date)}</small>{row.notes&&<p>{row.notes}</p>}</div><div className="ow-row-end"><button className="ow-edit" onClick={()=>{setEditingClinicId(row.id);setClinicTitle(row.title);setClinicArea(row.area);setClinicDue(row.due_date||"");setClinicNotes(row.notes);setShowForm(true)}}>Modifica</button><select disabled={saving} value={row.status} onChange={e=>void setCheckStatus(row,e.target.value as ClinicCheck["status"])}><option value="todo">Da fare</option><option value="in_progress">In corso</option><option value="done">Completata</option><option value="blocked">Bloccata</option></select></div></article>)}</div>:active==="Incasso"?<div className="ow-list">{filteredReceivables.length===0?<div className="ow-empty"><b>Nessuna fattura registrata</b><span>Inserisci una fattura per iniziare a monitorare le scadenze.</span></div>:filteredReceivables.map(row=><article className="ow-row" key={row.id}><div className="ow-row-main"><b>{row.customer_name} <small>#{row.invoice_number}</small></b><small>Emessa {date(row.issue_date)} · Scadenza {date(row.due_date)}</small>{row.notes&&<p>{row.notes}</p>}</div><div className="ow-row-end"><b>{euro(Number(row.amount_cents))}</b><button className="ow-edit" onClick={()=>{setEditingReceivableId(row.id);setCustomer(row.customer_name);setInvoice(row.invoice_number);setIssueDate(row.issue_date);setDueDate(row.due_date);setAmount((Number(row.amount_cents)/100).toFixed(2).replace(".",","));setInvoiceNotes(row.notes);setShowForm(true)}}>Modifica</button><span className={"ow-status "+(row.status==="paid"?"paid":row.status==="disputed"?"disputed":row.status==="cancelled"?"cancelled":row.due_date<today()?"overdue":"open")}>{row.status==="paid"?"Incassata":row.status==="disputed"?"Contestata":row.status==="cancelled"?"Annullata":row.due_date<today()?"Scaduta":"Aperta"}</span><select disabled={saving} value={row.status} onChange={e=>void setReceivableStatus(row,e.target.value as Receivable["status"])}><option value="open">Aperta</option><option value="paid">Segna incassata</option><option value="disputed">Contestata</option><option value="cancelled">Annullata</option></select></div></article>)}</div>:<div className="ow-list">{filteredRequests.length===0?<div className="ow-empty"><b>Nessuna richiesta acquisto</b><span>Crea una richiesta interna e registra i preventivi ricevuti.</span></div>:filteredRequests.map(row=>{const qs=quotes.filter(q=>q.request_id===row.id).sort((a,b)=>a.amount_cents-b.amount_cents);return <article className="ow-request" key={row.id}><div className="ow-request-top"><div><b>{row.title}</b><small>{row.needed_by?"Necessario entro "+date(row.needed_by):"Nessuna data richiesta"} · {qs.length} {qs.length===1?"preventivo":"preventivi"}</small>{row.description&&<p>{row.description}</p>}</div><span className="ow-status open">{({draft:"Bozza",collecting_quotes:"Raccolta offerte",review:"Da valutare",approved:"Approvata internamente",rejected:"Rifiutata",cancelled:"Annullata"} as Record<string,string>)[row.status]}</span></div>{qs.length>0&&<div className="ow-quotes">{qs.map((q,i)=><div key={q.id}><span>{i===0?"Prezzo più basso · ":""}{q.supplier_name}</span><b>{euro(Number(q.amount_cents))}</b><small>{q.delivery_days===null?"Consegna n.d.":q.delivery_days+" gg"}{q.valid_until?" · Valido fino al "+date(q.valid_until):""}</small><button className="ow-edit" onClick={()=>{setEditingQuoteId(q.id);setQuoteSupplier(q.supplier_name);setQuoteAmount((Number(q.amount_cents)/100).toFixed(2).replace(".",","));setQuoteDelivery(q.delivery_days===null?"":String(q.delivery_days));setQuoteValid(q.valid_until||"");setQuoteNotes(q.notes);setShowQuoteFor(row.id)}}>Modifica</button></div>)}</div>}<div className="ow-actions"><button onClick={()=>{setEditingRequestId(row.id);setRequestTitle(row.title);setRequestDescription(row.description);setNeededBy(row.needed_by||"");setShowForm(true)}}>Modifica richiesta</button><button onClick={()=>{setEditingQuoteId(null);setQuoteSupplier("");setQuoteAmount("");setQuoteDelivery("");setQuoteValid("");setQuoteNotes("");setShowQuoteFor(row.id)}}>＋ Aggiungi preventivo</button><select disabled={saving} value={row.status} onChange={e=>void updateRequest(row,e.target.value as PurchaseRequest["status"])}><option value="draft">Bozza</option><option value="collecting_quotes">Raccolta offerte</option><option value="review">Da valutare</option><option value="approved">Approvata internamente</option><option value="rejected">Rifiutata</option><option value="cancelled">Annullata</option></select></div></article>})}</div>}
  {showForm&&<div className="ow-form">{active==="Clinic Ops"?<><h3>{editingClinicId?"Modifica voce di checklist":"Nuova voce di checklist"}</h3><label className="ow-field">Attività<input maxLength={200} value={clinicTitle} onChange={e=>setClinicTitle(e.target.value)} placeholder="Es. Verificare modulistica aggiornata"/></label><label className="ow-field">Area<select value={clinicArea} onChange={e=>setClinicArea(e.target.value)}>{["Amministrazione","Accoglienza","Documentazione","Struttura","Organizzazione"].map(x=><option key={x}>{x}</option>)}</select></label><label className="ow-field">Scadenza<input type="date" value={clinicDue} onChange={e=>setClinicDue(e.target.value)}/></label><label className="ow-field">Note operative<textarea maxLength={4000} value={clinicNotes} onChange={e=>setClinicNotes(e.target.value)} placeholder="Solo informazioni amministrative. Non inserire dati di pazienti."/></label><button className="ow-primary" disabled={saving||clinicTitle.trim().length<2} onClick={()=>void saveClinic()}>{saving?"Salvataggio…":editingClinicId?"Aggiorna voce":"Salva voce"}</button></>:active==="Incasso"?<><h3>{editingReceivableId?"Modifica fattura":"Registra una fattura"}</h3><label className="ow-field">Cliente / debitore<input maxLength={160} value={customer} onChange={e=>setCustomer(e.target.value)} placeholder="Nome azienda o cliente"/></label><label className="ow-field">Numero fattura<input maxLength={80} value={invoice} onChange={e=>setInvoice(e.target.value)} placeholder="Es. FT-2026-001"/></label><div className="ow-form-grid"><label className="ow-field">Data emissione<input type="date" value={issueDate} onChange={e=>setIssueDate(e.target.value)}/></label><label className="ow-field">Scadenza<input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/></label></div>{euroInput("Importo (EUR)",amount,setAmount)}<label className="ow-field">Note<input maxLength={4000} value={invoiceNotes} onChange={e=>setInvoiceNotes(e.target.value)} placeholder="Riferimento interno facoltativo"/></label><button className="ow-primary" disabled={saving||customer.trim().length<2||!invoice.trim()||!amount||moneyToCents(amount)<=0||dueDate<issueDate} onClick={()=>void saveReceivable()}>{saving?"Salvataggio…":editingReceivableId?"Aggiorna fattura":"Registra fattura"}</button></>:<><h3>{editingRequestId?"Modifica richiesta di acquisto":"Nuova richiesta di acquisto"}</h3><label className="ow-field">Cosa serve?<input maxLength={200} value={requestTitle} onChange={e=>setRequestTitle(e.target.value)} placeholder="Es. Materiale per ufficio"/></label><label className="ow-field">Descrizione e requisiti<textarea maxLength={4000} value={requestDescription} onChange={e=>setRequestDescription(e.target.value)} placeholder="Specifiche, quantità, vincoli e note"/></label><label className="ow-field">Necessario entro<input type="date" value={neededBy} onChange={e=>setNeededBy(e.target.value)}/></label><button className="ow-primary" disabled={saving||requestTitle.trim().length<2} onClick={()=>void saveRequest()}>{saving?"Salvataggio…":editingRequestId?"Aggiorna richiesta":"Crea richiesta"}</button></>}</div>}
  {showQuoteFor&&<div className="ow-overlay"><div className="ow-form ow-quote-form"><button className="ow-close" onClick={()=>setShowQuoteFor(null)}>×</button><h3>{editingQuoteId?"Modifica preventivo":"Registra un preventivo ricevuto"}</h3><label className="ow-field">Fornitore<input maxLength={160} value={quoteSupplier} onChange={e=>setQuoteSupplier(e.target.value)} placeholder="Nome fornitore"/></label>{euroInput("Totale offerta (EUR)",quoteAmount,setQuoteAmount)}<label className="ow-field">Consegna prevista (giorni)<input type="number" min="0" max="3650" value={quoteDelivery} onChange={e=>setQuoteDelivery(e.target.value)}/></label><label className="ow-field">Offerta valida fino al<input type="date" value={quoteValid} onChange={e=>setQuoteValid(e.target.value)}/></label><label className="ow-field">Note<textarea maxLength={3000} value={quoteNotes} onChange={e=>setQuoteNotes(e.target.value)}/></label><div className="ow-actions"><button onClick={()=>setShowQuoteFor(null)}>Annulla</button><button className="ow-primary" disabled={saving||quoteSupplier.trim().length<2||!quoteAmount||moneyToCents(quoteAmount)<=0||(quoteDelivery!==""&&(!Number.isInteger(Number(quoteDelivery))||Number(quoteDelivery)<0||Number(quoteDelivery)>3650))} onClick={()=>void saveQuote()}>{saving?"Salvataggio…":editingQuoteId?"Aggiorna preventivo":"Salva preventivo"}</button></div></div></div>}
  <p className="ow-footnote">I dati sono visibili solo ai membri autorizzati del workspace. Lo strumento registra informazioni operative: non emette fatture, non incassa denaro, non effettua ordini e non invia comunicazioni.</p>
 </section>;
}
