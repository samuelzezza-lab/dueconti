"use client";

import { ChangeEvent, useMemo, useRef, useState } from 'react';

type Row = {
  id: string; docId: string; source: string; date: string; supplier: string; number: string;
  site: string; description: string; quantity: number; unitPrice: number; lineTotal: number; invoiceTotal: number;
};
type Alert = { id: string; kind: 'price' | 'duplicate'; severity: 'high' | 'medium'; title: string; detail: string; value: number; supplier: string; source: string };
const money = (n: number) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(n);
const fmtDate = (s: string) => { if (!s) return '—'; const d = new Date(s); return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('it-IT'); };
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const demoRows: Row[] = [
  { id:'1',docId:'d1',source:'demo',date:'2026-09-04',supplier:'Alfa Packaging S.r.l.',number:'FT-1042',site:'Torino',description:'Scatola cartone standard',quantity:100,unitPrice:.42,lineTotal:42,invoiceTotal:280 },
  { id:'2',docId:'d2',source:'demo',date:'2026-10-04',supplier:'Alfa Packaging S.r.l.',number:'FT-1098',site:'Milano',description:'Scatola cartone standard',quantity:100,unitPrice:.55,lineTotal:55,invoiceTotal:360 },
  { id:'3',docId:'d3',source:'demo',date:'2026-11-04',supplier:'Alfa Packaging S.r.l.',number:'FT-1130',site:'Bologna',description:'Scatola cartone standard',quantity:100,unitPrice:.44,lineTotal:44,invoiceTotal:295 },
  { id:'4',docId:'d4',source:'demo',date:'2026-09-12',supplier:'Ufficio Pro S.p.A.',number:'UP-882',site:'Torino',description:'Toner laser modello X',quantity:2,unitPrice:49.9,lineTotal:99.8,invoiceTotal:180 },
  { id:'5',docId:'d5',source:'demo',date:'2026-11-12',supplier:'Ufficio Pro S.p.A.',number:'UP-941',site:'Milano',description:'Toner laser modello X',quantity:2,unitPrice:64.9,lineTotal:129.8,invoiceTotal:210 },
  { id:'6',docId:'d6',source:'demo',date:'2026-10-18',supplier:'Pulito Servizi S.r.l.',number:'PS-401',site:'Torino',description:'Detergente professionale 5L',quantity:12,unitPrice:3.2,lineTotal:38.4,invoiceTotal:120 },
  { id:'7',docId:'d7',source:'demo',date:'2026-10-18',supplier:'Pulito Servizi S.r.l.',number:'PS-401',site:'Torino',description:'Detergente professionale 5L',quantity:12,unitPrice:3.2,lineTotal:38.4,invoiceTotal:120 },
];

function csvRows(text: string, fileName: string): Row[] {
  const lines: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  const input = text.replace(/^\uFEFF/, '');
  for (let i=0;i<input.length;i++) {
    const ch=input[i];
    if (ch === '"' && quoted && input[i+1] === '"') { cell+='"'; i++; }
    else if (ch === '"') quoted=!quoted;
    else if ((ch === ',' || ch === ';' || ch === '\t') && !quoted) { row.push(cell.trim()); cell=''; }
    else if ((ch === '\n' || ch === '\r') && !quoted) { if (cell || row.length) { row.push(cell.trim()); lines.push(row); } row=[]; cell=''; if (ch === '\r' && input[i+1] === '\n') i++; }
    else cell+=ch;
  }
  if (cell || row.length) { row.push(cell.trim()); lines.push(row); }
  if (lines.length < 2) return [];
  const headers=lines[0].map((h)=>norm(h));
  const idx=(...names:string[])=>headers.findIndex((h)=>names.some((n)=>h===norm(n)));
  const at=(cells:string[], ...names:string[])=>{const i=idx(...names);return i<0?'':(cells[i]||'').trim();};
  const num=(s:string)=>{const v=Number(s.replace(/\s/g,'').replace(/\.(?=.*[,])/g,'').replace(',','.').replace(/[€]/g,''));return Number.isFinite(v)?v:0;};
  return lines.slice(1).filter((cells)=>cells.some(Boolean)).map((cells,i)=>{
    const supplier=at(cells,'fornitore','supplier','cedente') || 'Fornitore non indicato';
    const number=at(cells,'numero_fattura','numero fattura','numero','invoice_number') || 'DOC-'+(i+1);
    const date=at(cells,'data','data_fattura','invoice_date');
    const description=at(cells,'descrizione','description','articolo','prodotto') || 'Voce non descritta';
    const quantity=num(at(cells,'quantita','quantità','quantity')) || 1;
    const unitPrice=num(at(cells,'prezzo_unitario','prezzo unitario','unit_price','prezzo'));
    const lineTotal=num(at(cells,'totale_riga','totale riga','line_total','importo_riga')) || quantity*unitPrice;
    const invoiceTotal=num(at(cells,'totale_fattura','totale fattura','invoice_total'));
    const site=at(cells,'sede','site','punto_vendita') || 'Sede non indicata';
    const docId=fileName+'|'+norm(supplier)+'|'+number+'|'+date;
    return {id:docId+'|'+i,docId,source:fileName,date,supplier,number,site,description,quantity,unitPrice,lineTotal,invoiceTotal};
  }).filter((r)=>r.unitPrice>0 || r.lineTotal>0);
}

function xmlRows(text: string, fileName: string): Row[] {
  const doc=new DOMParser().parseFromString(text,'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('XML non valido: '+fileName);
  const all=(root:ParentNode,tag:string)=>Array.from((root as Document).getElementsByTagNameNS ? (root as Document).getElementsByTagNameNS('*',tag) : []);
  const first=(root:ParentNode,tag:string)=>all(root,tag)[0]?.textContent?.trim() || '';
  const bodies=all(doc,'FatturaElettronicaBody');
  if (!bodies.length) throw new Error('Non trovo una fattura elettronica FatturaPA in '+fileName);
  const supplierNode=all(doc,'CedentePrestatore')[0];
  const supplier=first(supplierNode || doc,'Denominazione') || [first(supplierNode || doc,'Nome'),first(supplierNode || doc,'Cognome')].filter(Boolean).join(' ') || 'Fornitore non indicato';
  const rows:Row[]=[];
  bodies.forEach((body,index)=>{
    const general=all(body,'DatiGeneraliDocumento')[0] || body;
    const number=first(general,'Numero') || 'DOC-'+(index+1);
    const date=first(general,'Data');
    const invoiceTotal=Number(first(general,'ImportoTotaleDocumento').replace(',','.')) || 0;
    const lines=all(body,'DettaglioLinee');
    const docId=fileName+'|'+norm(supplier)+'|'+number+'|'+date+'|'+index;
    if (!lines.length) rows.push({id:docId,docId,source:fileName,date,supplier,number,site:'Sede non indicata',description:'Totale fattura',quantity:1,unitPrice:invoiceTotal,lineTotal:invoiceTotal,invoiceTotal});
    lines.forEach((line,i)=>{
      const quantity=Number(first(line,'Quantita').replace(',','.')) || 1;
      const unitPrice=Number(first(line,'PrezzoUnitario').replace(',','.')) || 0;
      const lineTotal=Number(first(line,'PrezzoTotale').replace(',','.')) || quantity*unitPrice;
      rows.push({id:docId+'|'+i,docId,source:fileName,date,supplier,number,site:'Sede non indicata',description:first(line,'Descrizione') || 'Voce non descritta',quantity,unitPrice,lineTotal,invoiceTotal});
    });
  });
  return rows;
}

function analyse(rows:Row[]): Alert[] {
  const alerts:Alert[]=[];
  const docs=new Map<string,Row[]>();
  rows.forEach(r=>{const k=r.supplier+'|'+r.number;docs.set(k,[...(docs.get(k)||[]),r]);});
  docs.forEach((items,key)=>{
    const ids=new Set(items.map(x=>x.docId));
    if(ids.size>1) alerts.push({id:'dup-'+key,kind:'duplicate',severity:'high',title:'Possibile fattura duplicata',detail:items[0].supplier+' · documento '+items[0].number+' compare in '+ids.size+' importazioni/documenti.',value:Math.max(...items.map(x=>x.invoiceTotal||x.lineTotal)),supplier:items[0].supplier,source:items.map(x=>x.source).join(', ')});
  });
  const groups=new Map<string,Row[]>();
  rows.filter(r=>r.unitPrice>0).forEach(r=>{const k=norm(r.description);groups.set(k,[...(groups.get(k)||[]),r]);});
  groups.forEach(items=>{
    if(items.length<2)return;
    items.forEach(item=>{
      const others=items.filter(x=>x.id!==item.id);
      if(!others.length)return;
      const prices=others.map(x=>x.unitPrice).sort((a,b)=>a-b);
      const mid=Math.floor(prices.length/2);
      const baseline=prices.length%2?prices[mid]:(prices[mid-1]+prices[mid])/2;
      if(baseline>0 && item.unitPrice>baseline*1.15){
        const delta=(item.unitPrice-baseline)*item.quantity;
        alerts.push({id:'price-'+item.id,kind:'price',severity:item.unitPrice>baseline*1.3?'high':'medium',title:'Prezzo unitario fuori storico',detail:item.description+' · '+item.site+' · '+money(item.unitPrice)+' contro riferimento '+money(baseline)+' ('+Math.round((item.unitPrice/baseline-1)*100)+'% ).',value:delta,supplier:item.supplier,source:item.source});
      }
    });
  });
  return alerts.sort((a,b)=>b.value-a.value);
}

export default function ConsolePage() {
  const [rows,setRows]=useState<Row[]>(demoRows);
  const [demo,setDemo]=useState(true);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [query,setQuery]=useState('');
  const fileRef=useRef<HTMLInputElement>(null);
  const alerts=useMemo(()=>analyse(rows),[rows]);
  const documents=useMemo(()=>{
    const map=new Map<string,{docId:string;date:string;supplier:string;number:string;total:number;site:string;source:string}>();
    rows.forEach(r=>{if(!map.has(r.docId))map.set(r.docId,{docId:r.docId,date:r.date,supplier:r.supplier,number:r.number,total:r.invoiceTotal,site:r.site,source:r.source});});
    map.forEach((d,k)=>{if(!d.total)d.total=rows.filter(r=>r.docId===k).reduce((s,r)=>s+r.lineTotal,0);});
    return Array.from(map.values()).sort((a,b)=>b.date.localeCompare(a.date));
  },[rows]);
  const spend=documents.reduce((s,d)=>s+d.total,0);
  const suppliers=new Set(rows.map(r=>r.supplier)).size;
  const visibleDocs=documents.filter(d=>(d.supplier+' '+d.number+' '+d.site).toLowerCase().includes(query.toLowerCase()));
  const topSuppliers=useMemo(()=>{
    const sums=new Map<string,number>();
    documents.forEach(d=>sums.set(d.supplier,(sums.get(d.supplier)||0)+d.total));
    return Array.from(sums.entries()).sort((a,b)=>b[1]-a[1]).slice(0,5);
  },[documents]);
  const importFiles=async(e:ChangeEvent<HTMLInputElement>)=>{
    const files=Array.from(e.target.files||[]);if(!files.length)return;
    setBusy(true);setError('');
    try{
      const imported:Row[]=[];
      for(const file of files){
        const content=await file.text();
        const ext=file.name.toLowerCase().split('.').pop();
        const parsed=ext==='xml'?xmlRows(content,file.name):ext==='csv'?csvRows(content,file.name):[];
        if(!parsed.length)throw new Error('Nessuna riga valida trovata in '+file.name+'. Usa CSV con intestazioni o XML FatturaPA.');
        imported.push(...parsed);
      }
      setRows(imported);setDemo(false);
    }catch(err){setError(err instanceof Error?err.message:'Errore durante l’importazione.');}
    finally{setBusy(false);if(fileRef.current)fileRef.current.value='';}
  };
  const exportReport=()=>{
    const head=['tipo','gravita','titolo','dettaglio','scostamento_eur','fornitore','fonte'];
    const values=alerts.map(a=>[a.kind,a.severity,a.title,a.detail,a.value.toFixed(2),a.supplier,a.source]);
    const csv=[head,...values].map(line=>line.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\n');
    const url=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='margine-report-anomalie.csv';a.click();URL.revokeObjectURL(url);
  };
  const downloadTemplate=()=>{
    const csv=[
      'data;fornitore;numero_fattura;descrizione;quantita;prezzo_unitario;totale_riga;totale_fattura;sede',
      '2026-10-04;Alfa Packaging S.r.l.;FT-1098;Scatola cartone standard;100;0,55;55,00;360,00;Milano'
    ].join('\\n');
    const url=URL.createObjectURL(new Blob(['\\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='margine-modello-importazione.csv';a.click();URL.revokeObjectURL(url);
  };
  const resetDemo=()=>{setRows(demoRows);setDemo(true);setError('');setQuery('');};
  return <main className="app-shell"><div className="app-wrap">
    <div className="app-topbar"><div><div className="app-kicker">MARGINE / WORKSPACE</div><h1>Controllo della spesa</h1><p>Analisi di fatture, fornitori e prezzi d’acquisto.</p></div><div className="app-actions"><button className="btn-secondary" onClick={downloadTemplate}>Scarica CSV modello ↓</button><button className="btn-secondary" onClick={resetDemo}>Ripristina demo</button><button className="btn-primary" onClick={()=>fileRef.current?.click()}>{busy?'Importazione…':'＋ Importa dati'}</button><input ref={fileRef} type="file" accept=".csv,.xml,text/csv,application/xml,text/xml" multiple hidden onChange={importFiles}/></div></div>
    <div className="privacy-strip"><span>▣</span><div><b>Elaborazione locale</b><small>I file vengono letti nel browser e non sono inviati a un server. Questa demo non salva i documenti.</small></div><span className={demo?'demo-chip':'live-chip'}>{demo?'DATI DIMOSTRATIVI':'DATI IMPORTATI'}</span></div>
    {error&&<div className="error-box" role="alert">{error}</div>}
    <div className="metric-grid">
      <div className="metric-card"><span>SPESA ANALIZZATA</span><strong>{money(spend)}</strong><small>{documents.length} documenti importati</small></div>
      <div className="metric-card"><span>FORNITORI</span><strong>{suppliers}</strong><small>denominazioni distinte</small></div>
      <div className="metric-card"><span>ALERT DA VERIFICARE</span><strong>{alerts.length}</strong><small>anomalie rilevate dalle regole</small></div>
      <div className="metric-card"><span>SCOSTAMENTO INDICATIVO</span><strong>{money(alerts.filter(a=>a.kind==='price').reduce((s,a)=>s+a.value,0))}</strong><small>non è un risparmio certificato</small></div>
    </div>
    <div className="content-grid">
      <section className="panel main-panel">
        <div className="panel-heading"><div><span className="panel-eyebrow">PRIORITÀ OPERATIVE</span><h2>Anomalie da verificare</h2><p>Ogni segnale deriva dai documenti caricati o dal dataset dimostrativo.</p></div><button className="btn-secondary" onClick={exportReport} disabled={!alerts.length}>Esporta report ↓</button></div>
        {alerts.length===0?<div className="empty-panel"><b>Nessuna anomalia rilevata</b><span>Con i dati attuali non emergono duplicati o scostamenti oltre la soglia del 15%.</span></div>:<div className="alert-list">{alerts.map(a=><article className="alert-row" key={a.id}><span className={'alert-icon '+(a.severity==='high'?'alert-red':'alert-amber')}>{a.kind==='duplicate'?'≋':'↗'}</span><div className="alert-copy"><div className="alert-title">{a.title}<span className={'severity '+(a.severity==='high'?'severity-high':'severity-medium')}>{a.severity==='high'?'PRIORITÀ ALTA':'DA CONTROLLARE'}</span></div><p>{a.detail}</p><small>{a.supplier} · Fonte: {a.source}</small></div><strong className="alert-value">{money(a.value)}</strong></article>)}</div>}
        <div className="method-note"><b>Come leggere gli alert</b><span>Lo scostamento confronta prezzi unitari con altre righe dalla descrizione simile presenti nei dati importati. Verifica sempre quantità, unità di misura, condizioni contrattuali e periodo prima di considerarlo un risparmio.</span></div>
      </section>
      <aside className="panel side-panel">
        <div className="panel-heading compact"><div><span className="panel-eyebrow">CONCENTRAZIONE</span><h2>Spesa per fornitore</h2></div></div>
        {topSuppliers.map(([name,total])=><div className="supplier-bar" key={name}><div><b>{name}</b><span>{money(total)}</span></div><div className="bar-track"><i style={{width:Math.max(3,spend?total/spend*100:0)+'%'}}/></div></div>)}
        <div className="side-foot">Calcolato sui documenti importati. Non include impegni o ordini non presenti nei file.</div>
      </aside>
    </div>
    <section className="panel documents-panel">
      <div className="panel-heading"><div><span className="panel-eyebrow">DOCUMENTI IMPORTATI</span><h2>Registro fatture</h2><p>Ricerca per fornitore, numero o sede.</p></div><input className="search-input" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cerca nel registro…"/></div>
      <div className="table-wrap"><table><thead><tr><th>DATA</th><th>FORNITORE</th><th>DOCUMENTO</th><th>SEDE</th><th>FONTE</th><th className="align-right">IMPORTO</th></tr></thead><tbody>{visibleDocs.map(d=><tr key={d.docId}><td>{fmtDate(d.date)}</td><td><b>{d.supplier}</b></td><td>{d.number}</td><td>{d.site}</td><td><span className="source-tag">{demo?'DEMO':'FILE'}</span></td><td className="align-right amount">{money(d.total)}</td></tr>)}</tbody></table>{!visibleDocs.length&&<div className="empty-panel">Nessun documento corrisponde alla ricerca.</div>}</div>
    </section>
    <footer className="app-footer"><span>MARGINE · PROTOTIPO OPERATIVO</span><span>Importazione CSV e XML FatturaPA · Analisi nel browser · Nessun dato trasmesso</span></footer>
  </div></main>;
}