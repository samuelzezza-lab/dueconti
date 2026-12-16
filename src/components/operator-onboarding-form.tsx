"use client";

import { FormEvent, useState } from "react";

const categories = [
  ["sanita","Sanità e strutture sanitarie"],
  ["dentisti","Dentisti e studi odontoiatrici"],
  ["veterinari","Veterinari e strutture veterinarie"],
  ["auto","Officine e servizi auto"],
  ["casa","Artigiani, installatori e servizi casa"],
  ["energia","Luce e gas"],
] as const;

export default function OperatorOnboardingForm() {
  const [busy,setBusy] = useState(false);
  const [result,setResult] = useState<{kind:"success"|"error";message:string}|null>(null);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setResult(null);
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch("/api/operatori/adesione",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(values),signal:AbortSignal.timeout(15000)});
      const payload = await response.json().catch(()=>({}));
      if (!response.ok) throw new Error(payload.error || "Non è stato possibile inviare la candidatura.");
      form.reset();
      setResult({kind:"success",message:"Candidatura ricevuta. La richiesta è in coda di verifica: non verrà pubblicata alcuna scheda prima dei controlli."});
    } catch(error) {
      setResult({kind:"error",message:error instanceof Error?error.message:"Errore temporaneo. Riprova più tardi."});
    } finally { setBusy(false); }
  }
  const field="field mt-1";
  return <form onSubmit={submit} className="space-y-4">
    <div><label className="text-sm font-bold" htmlFor="categoria">Categoria *</label><select className={field} id="categoria" name="categoria" required defaultValue=""><option value="" disabled>Seleziona la categoria</option>{categories.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></div>
    <div><label className="text-sm font-bold" htmlFor="nome_attivita">Nome attività / insegna *</label><input className={field} id="nome_attivita" name="nome_attivita" required minLength={2} maxLength={160} autoComplete="organization" /></div>
    <div className="grid gap-4 sm:grid-cols-2"><div><label className="text-sm font-bold" htmlFor="ragione_sociale">Ragione sociale</label><input className={field} id="ragione_sociale" name="ragione_sociale" maxLength={180}/></div><div><label className="text-sm font-bold" htmlFor="partita_iva">Partita IVA</label><input className={field} id="partita_iva" name="partita_iva" inputMode="numeric" maxLength={16}/></div></div>
    <div><label className="text-sm font-bold" htmlFor="referente">Nome del referente *</label><input className={field} id="referente" name="referente" required minLength={2} maxLength={120} autoComplete="name"/></div>
    <div className="grid gap-4 sm:grid-cols-2"><div><label className="text-sm font-bold" htmlFor="email">Email di contatto *</label><input className={field} id="email" name="email" type="email" required maxLength={254} autoComplete="email"/></div><div><label className="text-sm font-bold" htmlFor="telefono">Telefono</label><input className={field} id="telefono" name="telefono" type="tel" maxLength={40} autoComplete="tel"/></div></div>
    <div><label className="text-sm font-bold" htmlFor="sito_web">Sito web</label><input className={field} id="sito_web" name="sito_web" type="url" placeholder="https://..." maxLength={500}/></div>
    <div className="grid gap-4 sm:grid-cols-2"><div><label className="text-sm font-bold" htmlFor="comune">Comune *</label><input className={field} id="comune" name="comune" required minLength={2} maxLength={100} autoComplete="address-level2"/></div><div><label className="text-sm font-bold" htmlFor="provincia">Provincia</label><input className={field} id="provincia" name="provincia" maxLength={80}/></div></div>
    <div><label className="text-sm font-bold" htmlFor="indirizzo">Indirizzo sede</label><input className={field} id="indirizzo" name="indirizzo" maxLength={220} autoComplete="street-address"/></div>
    <div><label className="text-sm font-bold" htmlFor="servizi_offerti">Servizi offerti e dettagli utili *</label><textarea className={field+" min-h-28"} id="servizi_offerti" name="servizi_offerti" required minLength={10} maxLength={3000} placeholder="Descrivi le prestazioni, le zone servite e le eventuali condizioni."/></div>
    <div><label className="text-sm font-bold" htmlFor="url_listino">URL del listino / pagina prezzi</label><input className={field} id="url_listino" name="url_listino" type="url" placeholder="https://..." maxLength={500}/></div>
    <div><label className="text-sm font-bold" htmlFor="url_feed">URL API o feed dati (se disponibile)</label><input className={field} id="url_feed" name="url_feed" type="url" placeholder="https://..." maxLength={500}/></div>
    <div><label className="text-sm font-bold" htmlFor="note_licenza">Licenza o autorizzazione al riutilizzo dei dati</label><textarea className={field+" min-h-20"} id="note_licenza" name="note_licenza" maxLength={1500} placeholder="Indica la licenza, il titolare dei dati o l'autorizzazione disponibile."/></div>
    <div className="space-y-3 rounded-xl border border-slate-200 p-4">
      <label className="flex items-start gap-3 text-sm leading-6"><input className="mt-1 h-4 w-4 shrink-0" type="checkbox" name="dichiara_titolo_dati" value="true" required/><span>Dichiaro di essere titolato a condividere i dati e i documenti indicati, oppure di poter ottenere l'autorizzazione necessaria prima della pubblicazione. *</span></label>
      <label className="flex items-start gap-3 text-sm leading-6"><input className="mt-1 h-4 w-4 shrink-0" type="checkbox" name="consente_contatto" value="true" required/><span>Acconsento a essere ricontattato per gestire questa candidatura. I dati non saranno pubblicati né usati per inviare comunicazioni promozionali. *</span></label>
    </div>
    <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden"><label htmlFor="fax">Lascia vuoto</label><input id="fax" name="fax" tabIndex={-1} autoComplete="off"/></div>
    {result&&<p role="status" aria-live="polite" className={"rounded-xl p-4 text-sm leading-6 "+(result.kind==="success"?"bg-emerald-50 text-emerald-900":"bg-rose-50 text-rose-900")}>{result.message}</p>}
    <button className="primary w-full disabled:cursor-wait disabled:opacity-60" type="submit" disabled={busy}>{busy?"Invio in corso…":"Invia candidatura"}</button>
    <p className="text-xs leading-5 text-slate-500">La candidatura resta privata e in attesa di verifica. L'invio non autorizza la pubblicazione di prezzi, nominativi o disponibilità. Per accesso, rettifica o cancellazione usa il recapito indicato nell'informativa privacy.</p>
  </form>;
}
