"use client";

import { useCallback,useEffect,useState } from "react";
import type { getOperatorSupabase } from "@/lib/operator/supabase";
type Client=ReturnType<typeof getOperatorSupabase>;
type EventRow={id:number;event_type:string;entity_type:string;entity_id:string|null;outcome:string;details:Record<string,string>;created_at:string};
const entityNames:Record<string,string>={"operator_tasks":"Attività","operator_clinic_checks":"Clinic Ops","operator_receivables":"Incasso","operator_purchase_requests":"Buyer","operator_purchase_quotes":"Buyer"};
const labels:Record<string,string>={
 "operator_tasks.insert":"Attività creata","operator_tasks.update":"Attività aggiornata","operator_tasks.delete":"Attività eliminata",
 "operator_clinic_checks.insert":"Voce checklist aggiunta","operator_clinic_checks.update":"Checklist aggiornata","operator_clinic_checks.delete":"Voce checklist eliminata",
 "operator_receivables.insert":"Fattura registrata","operator_receivables.update":"Stato fattura aggiornato","operator_receivables.delete":"Fattura eliminata",
 "operator_purchase_requests.insert":"Richiesta acquisto creata","operator_purchase_requests.update":"Richiesta aggiornata","operator_purchase_requests.delete":"Richiesta eliminata",
 "operator_purchase_quotes.insert":"Preventivo registrato","operator_purchase_quotes.update":"Preventivo aggiornato","operator_purchase_quotes.delete":"Preventivo eliminato"
};
export default function OperatorAudit({supabase,workspaceId}:{supabase:Client;workspaceId:string}){
 const [rows,setRows]=useState<EventRow[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 const load=useCallback(async()=>{setLoading(true);setError("");try{const r=await supabase.from("operator_audit_events").select("id,event_type,entity_type,entity_id,outcome,details,created_at").eq("workspace_id",workspaceId).order("created_at",{ascending:false}).limit(40);if(r.error)throw r.error;setRows((r.data||[]) as EventRow[])}catch(e){setError(e instanceof Error?e.message:"Registro non disponibile")}finally{setLoading(false)}},[supabase,workspaceId]);
 useEffect(()=>{void load()},[load]);
 return <section className="oa-panel" id="op-audit"><div className="oa-heading"><div><div className="oa-kicker">TRASPARENZA E CONTROLLO</div><h2>Registro attività</h2><p>Storico automatico delle modifiche effettuate nel workspace. Nei dettagli non vengono copiati note, importi o nomi di clienti e fornitori.</p></div><button onClick={()=>void load()} disabled={loading}>Aggiorna</button></div>{error&&<div className="oa-error">{error}</div>}{loading?<div className="oa-empty">Caricamento registro…</div>:rows.length===0?<div className="oa-empty"><b>Nessuna attività registrata</b><span>Le modifiche ai reparti appariranno qui automaticamente.</span></div>:<div className="oa-list">{rows.map(row=><article className="oa-row" key={row.id}><span className="oa-dot"/><div><b>{labels[row.event_type]||"Modifica registrata"}</b><small>{row.details?.department==="clinic_ops"?"Clinic Ops":row.details?.department==="incasso"?"Incasso":row.details?.department==="buyer"?"Buyer":entityNames[row.entity_type]||row.entity_type.replace("operator_","").replaceAll("_"," ")}</small></div><time>{new Date(row.created_at).toLocaleString("it-IT",{dateStyle:"short",timeStyle:"short"})}</time></article>)}</div>}<div className="oa-foot">Registro consultabile dai membri del workspace. Gli eventi sono generati dal database e non possono essere modificati dall'interfaccia.</div></section>;
}
