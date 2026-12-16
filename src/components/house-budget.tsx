"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AuthPanel from "@/components/auth-panel";
import { readSamuelSession, refreshSamuelSession, signOutSamuel, SAMUEL_SESSION_KEY, type SamuelSession } from "@/lib/samuel-auth";
import { localDateISO } from "@/lib/local-date";
import { parseEuroAmount } from "@/lib/parse-euro-amount";

const SB_URL = process.env.NEXT_PUBLIC_SAMUEL_AUTH_SUPABASE_URL || "https://cetoufgylarhsvjbmbxb.supabase.co";
const SB_KEY = process.env.NEXT_PUBLIC_SAMUEL_AUTH_SUPABASE_ANON_KEY || "sb_publishable_ZB8wJti6f9vNVNjd_j4YHg_mXt6fypP";
type Session = SamuelSession;
type Member = { user_id:string; display_name:string; role:string };
type Household = { id:string; name:string; invite_code:string };
type Membership = { household_id:string; role:string; display_name:string; households:Household };
type ReceiptItem = { id:string; name:string; quantity:number; unit:string; unit_price:number; total_price:number; household_receipt_item_shares?:{user_id:string;share_amount:number}[] };
type Receipt = { id:string; household_id:string; merchant:string|null; purchased_at:string; total:number; paid_by:string; status:string; image_path:string|null; expense_id:string|null; household_receipt_items:ReceiptItem[] };
type DraftItem = { key:string; name:string; quantity:string; unit:string; unitPrice:string; totalPrice:string; assigned:string[] };
type Settlement = { id:string; from_user:string; to_user:string; amount:number; note:string|null; paid_at:string };
type ManualExpense = { id:string; description:string; amount:number; paid_by:string; expense_date:string; household_expense_shares:{user_id:string;share_amount:number}[] };
type OCRWindow = Window & { Tesseract?: { recognize:(image:File,langs:string,options?:{logger?:(m:{status?:string;progress?:number})=>void})=>Promise<{data:{text:string}}> } };

async function api(path:string,session:Session,options:RequestInit={}){
 const headers=new Headers(options.headers);
 headers.set("apikey",SB_KEY);headers.set("Authorization","Bearer "+session.access_token);
 if(options.body&&!headers.has("Content-Type")&&!(options.body instanceof FormData))headers.set("Content-Type","application/json");
 const r=await fetch(SB_URL+"/rest/v1/"+path,{...options,headers,signal:options.signal||AbortSignal.timeout(12000)});
 const text=await r.text();let data:unknown=null;try{data=text?JSON.parse(text):null;}catch{data=text;}
 if(!r.ok){const err=data as {message?:string;details?:string;hint?:string};throw new Error(err?.message||err?.details||"Operazione non riuscita.");}
 return data;
}
function money(n:number){return n.toLocaleString("it-IT",{style:"currency",currency:"EUR"});}
function euro(value:string){return parseEuroAmount(value);}
function splitCents(amount:number,ids:string[]){const cents=Math.round(amount*100);const base=Math.floor(cents/ids.length);let rest=cents-base*ids.length;return ids.map((user_id)=>({user_id,share_amount:(base+(rest-->0?1:0))/100}));}
function parseReceipt(text:string):{merchant:string;items:DraftItem[];date:string}{
 const lines=text.split(/\r?\n/).map(x=>x.replace(/\s+/g," ").trim()).filter(Boolean);
 const skip=/(totale|subtotale|imponibile|iva|pagamento|contanti|carta|bancomat|resto|sconto|risparmio|documento|commerciale|partita iva|codice fiscale|grazie|pezzi|articoli|operatore|cassa|scontrino|data|ora|tel\.?|www\.|http)/i;
 const items:DraftItem[]=[];
 for(const line of lines){
  if(skip.test(line)||line.length<5)continue;
  const match=line.match(/^(.{3,65}?)\s+([0-9]{1,4}[,.][0-9]{2})\s*€?$/);
  if(!match)continue;
  const name=match[1].replace(/^[*x\s]+/i,"").trim();
  const price=euro(match[2]);
  if(!name||price<=0||/^[0-9\s./-]+$/.test(name))continue;
  items.push({key:crypto.randomUUID(),name,quantity:"1",unit:"pz",unitPrice:price.toFixed(2),totalPrice:price.toFixed(2),assigned:[]});
 }
 const merchant=lines.find(x=>x.length>3&&x.length<55&&!skip.test(x))||"Negozio";
 const dateMatch=text.match(/\b([0-3]?\d)[/.-]([01]?\d)[/.-](20\d\d)\b/);
 let date=localDateISO();
 if(dateMatch){const [,d,m,y]=dateMatch;date=y+"-"+m.padStart(2,"0")+"-"+d.padStart(2,"0");}
 return {merchant,items:items.slice(0,60),date};
}
async function receiptImage(file:File):Promise<File>{
 const allowed=["image/jpeg","image/png","image/webp","image/heic"];
 if(!allowed.includes(file.type))throw new Error("Formato non supportato. Usa JPG, PNG, WebP o HEIC.");
 if(file.size===0||file.size>10*1024*1024)throw new Error("La foto deve pesare al massimo 10 MB.");
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const jpeg=bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff;
 const png=bytes[0]===0x89&&bytes[1]===0x50&&bytes[2]===0x4e&&bytes[3]===0x47;
 const webp=String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP";
 const heic=String.fromCharCode(...bytes.slice(4,8))==="ftyp"&&/^(heic|heix|hevc|hevx|mif1|msf1|heis|hevm|hevs)$/.test(String.fromCharCode(...bytes.slice(8,12)));
 if(!(jpeg||png||webp||heic))throw new Error("Il file non sembra una vera immagine JPG, PNG, WebP o HEIC.");
 return file;
}
async function prepareOCRImage(file:File):Promise<File>{try{const bitmap=await createImageBitmap(file);const scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext("2d");if(!ctx){bitmap.close();return file;}ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/jpeg",.88));return blob?new File([blob],"receipt-ocr.jpg",{type:"image/jpeg"}):file;}catch{return file;}}

export default function HouseBudget({ active = true }: { active?: boolean }){
 const [session,setSession]=useState<Session|null>(null);
 const [showDemoAuth,setShowDemoAuth]=useState(false);
 const [demoTab,setDemoTab]=useState<"balances"|"receipts"|"settlements">("balances");
 const [authReady,setAuthReady]=useState(false);
 const [displayName,setDisplayName]=useState("");
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");const [error,setError]=useState("");
 const [membership,setMembership]=useState<Membership|null>(null);const [houseName,setHouseName]=useState("");const [invite,setInvite]=useState("");
 const [members,setMembers]=useState<Member[]>([]);const [receipts,setReceipts]=useState<Receipt[]>([]);const [settlements,setSettlements]=useState<Settlement[]>([]);const [manualExpenses,setManualExpenses]=useState<ManualExpense[]>([]);
 const [manualDescription,setManualDescription]=useState("");const [manualAmount,setManualAmount]=useState("");const [manualPayer,setManualPayer]=useState("");const [manualAssigned,setManualAssigned]=useState<string[]>([]);
 const [merchant,setMerchant]=useState("");const [purchasedAt,setPurchasedAt]=useState(localDateISO());const [paidBy,setPaidBy]=useState("");
 const [draft,setDraft]=useState<DraftItem[]>([]);const [image,setImage]=useState<File|null>(null);const [ocrBusy,setOcrBusy]=useState(false);const [ocrProgress,setOcrProgress]=useState(0);const [receiptOpen,setReceiptOpen]=useState(false);
 const [settlementFrom,setSettlementFrom]=useState("");const [settlementTo,setSettlementTo]=useState("");const [settlementAmount,setSettlementAmount]=useState("");
 const fileRef=useRef<HTMLInputElement>(null);

 const refreshSession=useCallback(async(current:Session)=>{
  const next=await refreshSamuelSession(current);setSession(next);return next;
 },[]);
 const loadData=useCallback(async(current:Session)=>{
  const s=await refreshSession(current);
  const mine=await api("household_members?select=household_id,role,display_name,households(id,name,invite_code)&user_id=eq."+s.user.id+"&limit=1",s) as Membership[];
  if(!mine?.length){setMembership(null);setMembers([]);setReceipts([]);setSettlements([]);setManualExpenses([]);return;}
  const m=mine[0];setMembership(m);
  const [people,items,payments,expenseRows]=await Promise.all([
   api("household_members?select=user_id,display_name,role&household_id=eq."+m.household_id+"&order=joined_at.asc",s),
   api("household_receipts?select=*,household_receipt_items(id,name,quantity,unit,unit_price,total_price,household_receipt_item_shares(user_id,share_amount))&household_id=eq."+m.household_id+"&status=neq.void&order=purchased_at.desc&limit=100",s),
   api("household_settlements?select=id,from_user,to_user,amount,note,paid_at&household_id=eq."+m.household_id+"&order=paid_at.desc&limit=100",s),
   api("household_expenses?select=id,description,amount,paid_by,expense_date,household_expense_shares(user_id,share_amount)&household_id=eq."+m.household_id+"&order=expense_date.desc&limit=100",s)
  ]);
  const memberRows=people as Member[];setMembers(memberRows);setReceipts(items as Receipt[]);setSettlements(payments as Settlement[]);setManualExpenses(expenseRows as ManualExpense[]);
  if(!paidBy&&memberRows.length)setPaidBy(memberRows[0].user_id);
  if(memberRows.length){setSettlementFrom(memberRows[0].user_id);setSettlementTo(memberRows[1]?.user_id||memberRows[0].user_id);setManualPayer(old=>old||memberRows[0].user_id);setManualAssigned(old=>old.length?old:memberRows.map(x=>x.user_id));}
 },[refreshSession,paidBy]);

 const lastSessionUserId=useRef<string|null>(null);
 useEffect(()=>{
  const saved=readSamuelSession();
  if(saved){lastSessionUserId.current=saved.user.id;setSession(saved);}
  setAuthReady(true);
 },[]);
 useEffect(()=>{
  const syncSession=()=>{
   const current=readSamuelSession();
   const nextUserId=current?.user.id??null;
   const identityChanged=lastSessionUserId.current!==nextUserId;
   lastSessionUserId.current=nextUserId;
   setSession(current);
   if(!current||identityChanged){
    setMembership(null);setMembers([]);setReceipts([]);setSettlements([]);setManualExpenses([]);
    setDraft([]);setImage(null);setReceiptOpen(false);setError("");setMessage("");
   }
  };
  const onStorage=(event:StorageEvent)=>{if(event.key===SAMUEL_SESSION_KEY)syncSession();};
  window.addEventListener("samuel:session-changed",syncSession);
  window.addEventListener("storage",onStorage);
  return()=>{window.removeEventListener("samuel:session-changed",syncSession);window.removeEventListener("storage",onStorage);};
 },[]);
 useEffect(()=>{
  if(!active||!session)return;
  let cancelled=false;
  let inFlight=false;
  let timer:number|undefined;
  const load=async()=>{
   if(cancelled||inFlight)return;
   inFlight=true;
   try{await loadData(session);}catch(e){if(!cancelled)setError(e instanceof Error?e.message:"Errore di sincronizzazione.");}
   finally{
    inFlight=false;
    if(!cancelled&&document.visibilityState==="visible")timer=window.setTimeout(load,30000);
   }
  };
  const onVisibility=()=>{if(document.visibilityState==="visible"&&!cancelled){if(timer)window.clearTimeout(timer);void load();}else if(timer){window.clearTimeout(timer);timer=undefined;}};
  void load();
  document.addEventListener("visibilitychange",onVisibility);
  return()=>{cancelled=true;if(timer)window.clearTimeout(timer);document.removeEventListener("visibilitychange",onVisibility);};
 },[active,session,loadData]);

 const balances=useMemo(()=>{
  const map=new Map<string,number>();members.forEach(m=>map.set(m.user_id,0));
  for(const receipt of receipts){map.set(receipt.paid_by,(map.get(receipt.paid_by)||0)+Number(receipt.total||0));for(const item of receipt.household_receipt_items||[])for(const share of item.household_receipt_item_shares||[])map.set(share.user_id,(map.get(share.user_id)||0)-Number(share.share_amount||0));}
  const receiptExpenseIds=new Set(receipts.map(r=>r.expense_id).filter(Boolean));
  for(const expense of manualExpenses){if(receiptExpenseIds.has(expense.id))continue;map.set(expense.paid_by,(map.get(expense.paid_by)||0)+Number(expense.amount||0));for(const share of expense.household_expense_shares||[])map.set(share.user_id,(map.get(share.user_id)||0)-Number(share.share_amount||0));}
  for(const payment of settlements){map.set(payment.from_user,(map.get(payment.from_user)||0)+Number(payment.amount));map.set(payment.to_user,(map.get(payment.to_user)||0)-Number(payment.amount));}
  return members.map(m=>({...m,balance:Math.round((map.get(m.user_id)||0)*100)/100}));
 },[members,receipts,settlements,manualExpenses]);
 const receiptExpenseIds=new Set(receipts.map(r=>r.expense_id).filter(Boolean));
 const visibleManualExpenses=manualExpenses.filter(e=>!receiptExpenseIds.has(e.id));
 const total=receipts.reduce((sum,r)=>sum+Number(r.total||0),0)+visibleManualExpenses.reduce((sum,e)=>sum+Number(e.amount||0),0);

 function signOut(){if(busy)return;setBusy(true);void signOutSamuel(session).finally(()=>{setSession(null);setMembership(null);setMembers([]);setReceipts([]);setSettlements([]);setManualExpenses([]);setMessage("Sei uscito dal tuo account.");setBusy(false);});}
 async function createHome(e:React.FormEvent){e.preventDefault();if(busy||!session)return;setBusy(true);setError("");try{await api("rpc/fuorisede_create_household",session,{method:"POST",body:JSON.stringify({p_name:houseName,p_display_name:displayName})});setHouseName("");await loadData(session);setMessage("Casa creata. Condividi il codice invito con i coinquilini.");}catch(e){setError(e instanceof Error?e.message:"Non riesco a creare la casa.");}finally{setBusy(false);}}
 async function joinHome(e:React.FormEvent){e.preventDefault();if(busy||!session)return;setBusy(true);setError("");try{await api("rpc/fuorisede_join_household",session,{method:"POST",body:JSON.stringify({p_invite_code:invite.trim(),p_display_name:displayName})});setInvite("");await loadData(session);setMessage("Sei entrato nella casa condivisa.");}catch(e){setError(e instanceof Error?e.message:"Codice invito non valido.");}finally{setBusy(false);}}
 async function runOCR(file:File){if(busy||ocrBusy)return;setOcrBusy(true);setError("");setMessage("");setOcrProgress(0);try{await receiptImage(file);setImage(file);const w=window as OCRWindow;if(!w.Tesseract){await new Promise<void>((resolve,reject)=>{const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";const timer=window.setTimeout(()=>reject(new Error("La lettura automatica sta impiegando troppo tempo. Puoi inserire i prodotti manualmente.")),20000);script.onload=()=>{window.clearTimeout(timer);resolve();};script.onerror=()=>{window.clearTimeout(timer);reject(new Error("Non riesco ad avviare la lettura automatica. Puoi inserire i prodotti manualmente."));};document.head.appendChild(script);});}const result=await (window as OCRWindow).Tesseract!.recognize(await prepareOCRImage(file),"ita+eng",{logger:m=>{if(m.progress!==undefined)setOcrProgress(Math.round(m.progress*100));}});const parsed=parseReceipt(result.data.text);setMerchant(parsed.merchant);setPurchasedAt(parsed.date);setDraft(parsed.items.map(x=>({...x,assigned:members.map(m=>m.user_id)})));setReceiptOpen(true);if(!parsed.items.length)setMessage("Foto letta, ma non ho riconosciuto le righe con sufficiente sicurezza. Inserisci o correggi i prodotti prima di salvare.");else setMessage("Lettura completata: controlla ogni prodotto e ogni prezzo prima di salvare.");}catch(e){setError(e instanceof Error?e.message:"Lettura scontrino non riuscita.");setReceiptOpen(true);}finally{setOcrBusy(false);}}
 function updateItem(key:string,patch:Partial<DraftItem>){setDraft(old=>old.map(x=>x.key===key?{...x,...patch}:x));}
 function addBlankItem(){setDraft(old=>[...old,{key:crypto.randomUUID(),name:"",quantity:"1",unit:"pz",unitPrice:"0,00",totalPrice:"0,00",assigned:members.map(m=>m.user_id)}]);}
 const draftTotal=draft.reduce((sum,x)=>sum+Math.max(0,euro(x.totalPrice)),0);
 async function saveReceipt(){if(busy||!session||!membership||!draft.length){setError("Aggiungi almeno un prodotto allo scontrino.");return;}if(draft.some(x=>!x.name.trim()||euro(x.totalPrice)<=0)){setError("Controlla descrizione e importo di ogni prodotto.");return;}if(!paidBy){setError("Seleziona chi ha pagato lo scontrino.");return;}setBusy(true);setError("");let uploadedImagePath:string|null=null;try{
   const householdId=membership.household_id;let imagePath:string|null=null;
   if(image){const ext=({"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/heic":"heic"} as Record<string,string>)[image.type]||"jpg";imagePath=householdId+"/"+session.user.id+"/"+crypto.randomUUID()+"."+ext;const upload=await fetch(SB_URL+"/storage/v1/object/household-receipts/"+imagePath,{method:"POST",headers:{apikey:SB_KEY,Authorization:"Bearer "+session.access_token,"Content-Type":image.type||"image/jpeg","x-upsert":"false"},body:image,signal:AbortSignal.timeout(20000)});if(!upload.ok)throw new Error("Non riesco a salvare la foto dello scontrino.");uploadedImagePath=imagePath;}
   const items=draft.map(item=>{const chosen=item.assigned.length?item.assigned:members.map(m=>m.user_id);if(!chosen.length)throw new Error("Nessun coinquilino da associare al prodotto.");const qty=Math.max(.001,euro(item.quantity));const lineTotal=Math.round(euro(item.totalPrice)*100)/100;return {name:item.name.trim(),quantity:qty,unit:item.unit,unit_price:Math.round((lineTotal/qty)*10000)/10000,total_price:lineTotal,shares:splitCents(lineTotal,chosen)};});
   await api("rpc/fuorisede_save_receipt",session,{method:"POST",body:JSON.stringify({p_household_id:householdId,p_paid_by:paidBy,p_merchant:merchant.trim()||"Scontrino",p_purchased_at:purchasedAt,p_image_path:imagePath,p_items:items})});
   uploadedImagePath=null;
   setReceiptOpen(false);setDraft([]);setImage(null);setMerchant("");await loadData(session);setMessage("Scontrino salvato e condiviso con tutta la casa.");
  }catch(e){if(uploadedImagePath)try{await fetch(SB_URL+"/storage/v1/object/household-receipts/"+uploadedImagePath,{method:"DELETE",headers:{apikey:SB_KEY,Authorization:"Bearer "+session.access_token},signal:AbortSignal.timeout(10000)});}catch{}setError(e instanceof Error?e.message:"Errore nel salvataggio dello scontrino.");}finally{setBusy(false);}}
 async function deleteReceipt(r:Receipt){if(busy||!session||!confirm("Eliminare questo scontrino e il relativo movimento?"))return;setBusy(true);try{if(r.image_path)await fetch(SB_URL+"/storage/v1/object/household-receipts/"+r.image_path,{method:"DELETE",headers:{apikey:SB_KEY,Authorization:"Bearer "+session.access_token},signal:AbortSignal.timeout(12000)});await api("rpc/fuorisede_delete_receipt",session,{method:"POST",body:JSON.stringify({p_receipt_id:r.id})});await loadData(session);setMessage("Scontrino eliminato.");}catch(e){setError(e instanceof Error?e.message:"Eliminazione non riuscita.");}finally{setBusy(false);}}
 async function saveManualExpense(e:React.FormEvent){e.preventDefault();if(busy||!session||!membership||!manualDescription.trim()||euro(manualAmount)<=0)return;const chosen=manualAssigned.length?manualAssigned:members.map(m=>m.user_id);if(!chosen.length)return;setBusy(true);setError("");try{await api("rpc/fuorisede_add_shared_expense",session,{method:"POST",body:JSON.stringify({p_household_id:membership.household_id,p_description:manualDescription.trim(),p_amount:Math.round(euro(manualAmount)*100)/100,p_paid_by:manualPayer||members[0].user_id,p_expense_date:localDateISO(),p_shares:splitCents(euro(manualAmount),chosen)})});setManualDescription("");setManualAmount("");await loadData(session);setMessage("Spesa condivisa registrata.");}catch(e){setError(e instanceof Error?e.message:"Spesa non registrata.");}finally{setBusy(false);}}
 async function deleteManualExpense(id:string){if(busy||!session||!confirm("Eliminare questa spesa condivisa?"))return;setBusy(true);try{await api("household_expenses?id=eq."+id,session,{method:"DELETE"});await loadData(session);setMessage("Spesa eliminata.");}catch(e){setError(e instanceof Error?e.message:"Eliminazione non riuscita.");}finally{setBusy(false);}}
 async function saveSettlement(e:React.FormEvent){e.preventDefault();if(busy||!session||!membership||settlementFrom===settlementTo||euro(settlementAmount)<=0)return;setBusy(true);try{await api("household_settlements",session,{method:"POST",body:JSON.stringify({household_id:membership.household_id,from_user:settlementFrom,to_user:settlementTo,amount:Math.round(euro(settlementAmount)*100)/100,created_by:session.user.id})});setSettlementAmount("");await loadData(session);setMessage("Pagamento registrato.");}catch(e){setError(e instanceof Error?e.message:"Pagamento non registrato.");}finally{setBusy(false);}}

 if(!authReady)return <section className="main-feed real-section"><p>Caricamento area coinquilini…</p></section>;
 return <section className="main-feed real-section house-pro">
  <div className="eyebrow-social">CASA · CONTABILITÀ CONDIVISA</div><div className="house-pro-head"><div><h1>Ogni spesa al suo posto.</h1><p className="real-intro">Scontrini letti, prodotti assegnati a chi li consuma, quote precise e saldi condivisi tra coinquilini.</p></div>{session&&<button className="house-logout" onClick={signOut} disabled={busy}>Esci</button>}</div>
  {error&&<div className="house-alert error">{error}</div>}{message&&<div className="house-alert">{message}</div>}
  {!session?<div className="house-demo">
    <div className="house-alert">ANTEPRIMA INTERATTIVA · DATI DIMOSTRATIVI</div>
    <div className="house-overview"><div><small>CASA CONDIVISA</small><h2>Casa Via Verdi</h2><span>3 coinquilini · esempio</span></div><div className="house-total"><small>SPESA DEL MESE</small><b>€ 486,70</b><span>4 spese registrate</span></div></div>
    <div className="house-invite"><div><b>Una casa, conti sempre chiari</b><small>Ogni spesa viene divisa tra le persone coinvolte.</small></div><span>DEMO</span></div>
    <div className="house-actions house-demo-tabs">
      <button className="house-primary" onClick={()=>setDemoTab("balances")}>Saldi</button>
      <button className="house-secondary" onClick={()=>setDemoTab("receipts")}>Scontrini</button>
      <button className="house-secondary" onClick={()=>setDemoTab("settlements")}>Rimborsi</button>
    </div>
    {demoTab==="balances"&&<div className="house-panel"><h3>Saldo di ogni coinquilino</h3><p className="house-panel-sub">Positivo = deve ricevere · negativo = deve dare.</p>{[{name:"Giulia",value:"+ € 42,50",cls:"positive"},{name:"Marco",value:"− € 18,20",cls:"negative"},{name:"Luca",value:"− € 24,30",cls:"negative"}].map(person=><div className="house-person-balance" key={person.name}><span className="house-person-avatar">{person.name[0]}</span><b>{person.name}</b><strong className={person.cls}>{person.value}</strong></div>)}</div>}
    {demoTab==="receipts"&&<div className="house-panel house-receipt-list"><h3>Ultimi scontrini</h3>{[{shop:"Supermercato · spesa settimanale",date:"12 dicembre",amount:"€ 68,40",items:"Pasta, latte, frutta, detersivo"},{shop:"Minimarket · prodotti casa",date:"10 dicembre",amount:"€ 24,30",items:"Carta, sapone, sacchi"}].map(row=><article key={row.shop}><div><b>{row.shop}</b><small>{row.date} · {row.items}</small></div><strong>{row.amount}</strong></article>)}</div>}
    {demoTab==="settlements"&&<div className="house-panel house-receipt-list"><h3>Rimborsi tra coinquilini</h3><article><div><b>Marco → Giulia</b><small>Rimborso bolletta · esempio</small></div><strong>€ 18,20</strong></article><article><div><b>Luca → Giulia</b><small>Spesa condivisa · esempio</small></div><strong>€ 24,30</strong></article></div>}
    <div className="house-panel"><h3>Come funziona</h3><p className="house-panel-sub">Fotografi uno scontrino, controlli i prodotti, scegli chi li divide e Samuel calcola automaticamente le quote. Puoi aggiungere anche affitto e bollette.</p><button className="house-primary" onClick={()=>setShowDemoAuth(true)}>Accedi per creare la tua casa</button></div>
    {showDemoAuth&&<div className="house-panel"><button className="house-secondary" onClick={()=>setShowDemoAuth(false)}>← Torna all'anteprima</button><AuthPanel onAuthenticated={setSession}/></div>}
  </div>
  :!membership?<div className="house-onboarding"><div className="house-onboarding-card"><span>🏠</span><h2>Crea la casa condivisa</h2><p>Apri lo spazio della tua casa e invita chi vive con te.</p><form onSubmit={createHome}><label>Nome della casa<input value={houseName} onChange={e=>setHouseName(e.target.value)} placeholder="Es. Casa Via Roma" required minLength={2}/></label><label>Il tuo nome<input value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Come ti vedranno i coinquilini" required minLength={2}/></label><button className="house-primary" disabled={busy}>Crea casa</button></form></div><div className="house-onboarding-card"><span>🔑</span><h2>Hai un codice invito?</h2><p>Entra nella casa creata da un coinquilino.</p><form onSubmit={joinHome}><label>Codice invito<input value={invite} onChange={e=>setInvite(e.target.value)} placeholder="Incolla il codice UUID" required/></label><label>Il tuo nome<input value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Come ti vedranno i coinquilini" required minLength={2}/></label><button className="house-secondary" disabled={busy}>Entra nella casa</button></form></div></div>
  :<>
   <div className="house-overview"><div><small>CASA CONDIVISA</small><h2>{membership.households.name}</h2><span>{members.length} {members.length===1?"persona":"persone"} · sincronizzazione automatica</span></div><div className="house-total"><small>SPESA REGISTRATA</small><b>{money(total)}</b><span>{receipts.length} scontrini</span></div></div>
   <div className="house-invite"><div><b>Invita i tuoi coinquilini</b><small>Il codice dà accesso solo a questa casa. Condividilo in privato.</small></div><code>{membership.households.invite_code}</code><button onClick={()=>{void navigator.clipboard.writeText(membership.households.invite_code);setMessage("Codice copiato.");}}>Copia</button></div>
   <div className="house-actions"><button className="house-primary" disabled={busy||ocrBusy} onClick={()=>{setReceiptOpen(true);setDraft([]);setImage(null);setMerchant("");}}>＋ Aggiungi scontrino</button><button className="house-secondary" disabled={busy||ocrBusy} onClick={()=>fileRef.current?.click()}>📷 Fotografa scontrino</button><input ref={fileRef} type="file" disabled={busy||ocrBusy} accept="image/jpeg,image/png,image/webp,image/heic" capture="environment" hidden onChange={e=>{const f=e.target.files?.[0];if(f)void runOCR(f);e.currentTarget.value="";}}/></div>
   {ocrBusy&&<div className="house-ocr-progress"><b>Leggo lo scontrino…</b><div><i style={{width:ocrProgress+"%"}}/></div><small>{ocrProgress}% · Controlla sempre i dati riconosciuti prima di salvare.</small></div>}
   {receiptOpen&&<div className="house-receipt-editor"><div className="house-editor-heading"><div><small>NUOVO MOVIMENTO</small><h2>Controlla lo scontrino</h2></div><button onClick={()=>setReceiptOpen(false)} disabled={busy}>×</button></div><div className="house-editor-meta"><label>Negozio<input value={merchant} onChange={e=>setMerchant(e.target.value)} placeholder="Nome del negozio"/></label><label>Data<input type="date" value={purchasedAt} onChange={e=>setPurchasedAt(e.target.value)}/></label><label>Pagato da<select value={paidBy||members[0]?.user_id||""} onChange={e=>setPaidBy(e.target.value)}>{members.map(m=><option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}</select></label></div>{image&&<small>Foto allegata: {image.name}</small>}<div className="house-items-head"><b>Prodotti e importi</b><button onClick={addBlankItem} disabled={busy}>＋ Aggiungi prodotto</button></div>{draft.map(item=><div className="house-item-edit" key={item.key}><div className="house-item-fields"><label>Prodotto<input value={item.name} onChange={e=>updateItem(item.key,{name:e.target.value})} placeholder="Es. Pasta"/></label><label>Quantità<input value={item.quantity} onChange={e=>updateItem(item.key,{quantity:e.target.value})}/></label><label>Unità<select value={item.unit} onChange={e=>updateItem(item.key,{unit:e.target.value})}>{["pz","kg","g","l","ml","confezione"].map(u=><option key={u}>{u}</option>)}</select></label><label>Prezzo €<input inputMode="decimal" value={item.totalPrice} onChange={e=>updateItem(item.key,{totalPrice:e.target.value,unitPrice:e.target.value})}/></label><button aria-label="Rimuovi prodotto" disabled={busy} onClick={()=>setDraft(old=>old.filter(x=>x.key!==item.key))}>×</button></div><div className="house-assignees"><small>Chi lo divide?</small>{members.map(m=><label key={m.user_id}><input type="checkbox" checked={item.assigned.includes(m.user_id)} onChange={e=>updateItem(item.key,{assigned:e.target.checked?[...item.assigned,m.user_id]:item.assigned.filter(id=>id!==m.user_id)})}/>{m.display_name}</label>)}</div></div>)}{!draft.length&&<p className="house-empty-inline">Nessun prodotto rilevato. Aggiungi le righe manualmente.</p>}<div className="house-editor-total"><span>Totale da registrare</span><b>{money(draftTotal)}</b></div><button className="house-primary" disabled={busy||!draft.length} onClick={()=>void saveReceipt()}>{busy?"Salvataggio…":"Conferma e condividi scontrino"}</button></div>}
   <div className="house-pro-grid"><div className="house-panel"><h3>Saldo di ogni coinquilino</h3><p className="house-panel-sub">Positivo = deve ricevere · negativo = deve dare.</p>{balances.map(b=><div className="house-person-balance" key={b.user_id}><span className="house-person-avatar">{b.display_name.slice(0,1).toUpperCase()}</span><b>{b.display_name}</b><strong className={b.balance>=0?"positive":"negative"}>{b.balance>0?"+":""}{money(b.balance)}</strong></div>)}</div><div className="house-panel"><h3>Registra un rimborso</h3><p className="house-panel-sub">Quando qualcuno restituisce soldi a un altro coinquilino.</p><form className="house-settlement-form" onSubmit={saveSettlement}><label>Chi paga<select value={settlementFrom} onChange={e=>setSettlementFrom(e.target.value)}>{members.map(m=><option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}</select></label><label>A chi<select value={settlementTo} onChange={e=>setSettlementTo(e.target.value)}>{members.map(m=><option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}</select></label><label>Importo €<input value={settlementAmount} onChange={e=>setSettlementAmount(e.target.value)} inputMode="decimal" placeholder="25,00" required/></label><button className="house-secondary" disabled={busy||settlementFrom===settlementTo}>Registra pagamento</button></form></div></div>
   <div className="house-panel house-manual-expense"><h3>Aggiungi affitto, bollette o altre spese</h3><p className="house-panel-sub">Per le spese senza scontrino puoi inserire l’importo e dividerlo tra le persone coinvolte.</p><form onSubmit={saveManualExpense}><label>Descrizione<input value={manualDescription} onChange={e=>setManualDescription(e.target.value)} placeholder="Es. bolletta luce, affitto, Wi-Fi" required/></label><div className="house-manual-row"><label>Importo €<input value={manualAmount} onChange={e=>setManualAmount(e.target.value)} inputMode="decimal" placeholder="450,00" required/></label><label>Pagata da<select value={manualPayer||members[0]?.user_id||""} onChange={e=>setManualPayer(e.target.value)}>{members.map(m=><option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}</select></label></div><div className="house-assignees"><small>Dividi tra:</small>{members.map(m=><label key={m.user_id}><input type="checkbox" checked={manualAssigned.includes(m.user_id)} onChange={e=>setManualAssigned(e.target.checked?[...manualAssigned,m.user_id]:manualAssigned.filter(id=>id!==m.user_id))}/>{m.display_name}</label>)}</div><button className="house-secondary" disabled={busy}>Registra e dividi la spesa</button></form></div>
   <div className="house-panel house-receipt-list"><h3>Altre spese condivise</h3>{visibleManualExpenses.length?visibleManualExpenses.map(e=><article key={e.id}><div><b>{e.description}</b><small>{new Date(e.expense_date+"T12:00:00").toLocaleDateString("it-IT")} · pagata da {members.find(m=>m.user_id===e.paid_by)?.display_name||"coinquilino"}</small></div><strong>{money(Number(e.amount))}</strong><button onClick={()=>void deleteManualExpense(e.id)} disabled={busy} aria-label="Elimina spesa">×</button></article>):<p>Nessuna altra spesa registrata.</p>}</div>
   <div className="house-panel house-receipt-list"><h3>Ultimi scontrini</h3>{receipts.length?receipts.map(r=><article key={r.id}><div><b>{r.merchant||"Scontrino"}</b><small>{new Date(r.purchased_at+"T12:00:00").toLocaleDateString("it-IT")} · pagato da {members.find(m=>m.user_id===r.paid_by)?.display_name||"coinquilino"}</small><small>{r.household_receipt_items?.length||0} prodotti · {r.household_receipt_items?.map(i=>i.name).slice(0,3).join(", ")}</small></div><strong>{money(Number(r.total))}</strong><button onClick={()=>void deleteReceipt(r)} disabled={busy} aria-label="Elimina scontrino">×</button></article>):<p>Ancora nessuno scontrino. Fotografa il primo per iniziare.</p>}</div>
   <div className="house-panel house-receipt-list"><h3>Rimborsi registrati</h3>{settlements.length?settlements.map(p=><article key={p.id}><div><b>{members.find(m=>m.user_id===p.from_user)?.display_name} → {members.find(m=>m.user_id===p.to_user)?.display_name}</b><small>{new Date(p.paid_at+"T12:00:00").toLocaleDateString("it-IT")}</small></div><strong>{money(Number(p.amount))}</strong></article>):<p>Nessun rimborso registrato.</p>}</div>
   <p className="house-sync-note">Le modifiche vengono salvate nel database condiviso. Gli altri telefoni si aggiornano automaticamente entro pochi secondi. La lettura OCR è assistita: verifica sempre prezzi, quantità e assegnazioni prima di confermare.</p>
  </>}
 </section>;
}
