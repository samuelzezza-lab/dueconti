(()=>{'use strict';
const $=s=>document.querySelector(s),eur=n=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(Number.isFinite(n)?n:0),num=id=>Math.max(0,Number($('#'+id)?.value||0)),fmt=n=>new Intl.NumberFormat('it-IT',{maximumFractionDigits:2}).format(n);
const cfg=window.DUECONTI_TAX_2026,calc=window.DUECONTI_CALC;
const ready=ids=>ids.every(id=>$('#'+id)&&$('#'+id).value!=='');
function setShare(){const u=new URL(location.href);document.querySelectorAll('form input,form select').forEach(el=>{if(el.id&&el.type!=='submit'&&el.type!=='range'){if(el.value!=='')u.searchParams.set(el.id,el.value);else u.searchParams.delete(el.id)}});history.replaceState(null,'',u);const box=$('#share');if(box)box.classList.remove('hidden');if($('#share-link'))$('#share-link').value=u.toString()}
function restore(){const p=new URLSearchParams(location.search);document.querySelectorAll('form input,form select').forEach(el=>{if(el.id&&p.has(el.id))el.value=p.get(el.id)});document.querySelectorAll('input[type=range]').forEach(r=>{const target=$('#'+r.id.replace(/-range$/,''));if(target)r.value=target.value})}
function renderEmployee(){setShare();if(!ready(['inps','municipal','region'])||(!window.DUECONTI_REGIONS_2026.regioni.find(x=>x.nome===$('#region').value)?.aliquotePerScaglione&&!ready(['regional']))){$('#result').innerHTML='';return}const r=calc.dipendente({ral:num('ral'),mesi:Number($('#months')?.value||13),inpsRate:num('inps'),regionalRate:num('regional'),municipalRate:num('municipal'),regione:$('#region')?.value},cfg,window.DUECONTI_REGIONS_2026);$('#result').innerHTML='<div class="result"><span class="tag">Simulazione indicativa · '+cfg.annoRiferimento+'</span><strong class="big">'+eur(r.nettoMensile)+' netti / mese</strong><div class="stats"><div class="stat"><small>Netto annuo</small><b>'+eur(r.netto)+'</b></div><div class="stat"><small>Contributi inseriti</small><b>'+eur(r.contributi)+'</b></div><div class="stat"><small>IRPEF lorda + addizionali</small><b>'+eur(r.irpefLorda+r.addizionaleRegionale+r.addizionaleComunale)+'</b></div></div><p class="hint">Imponibile semplificato: '+eur(r.imponibile)+'. '+r.nota+'</p></div>'}
function renderPiva(){setShare();if(!ready(['coef','pension'])){$('#result').innerHTML='';return}const r=calc.forfettario({fatturato:num('revenue'),coefficiente:num('coef'),aliquota:Number($('#taxrate')?.value||15),contributiRate:num('pension'),costi:num('other')});$('#result').innerHTML='<div class="result"><span class="tag">Simulazione forfettario · '+cfg.annoRiferimento+'</span><strong class="big">'+eur(r.disponibileMensile)+' disponibili / mese</strong><div class="stats"><div class="stat"><small>Disponibile annuo</small><b>'+eur(r.disponibile)+'</b></div><div class="stat"><small>Contributi stimati</small><b>'+eur(r.contributi)+'</b></div><div class="stat"><small>Imposta sostitutiva</small><b>'+eur(r.imposta)+'</b></div><div class="stat"><small>Accantonamento mensile imposte + contributi</small><b>'+eur(r.accantonamentoMensileF24)+'</b></div></div><p class="hint">Reddito forfettario: '+eur(r.reddito)+'. '+r.nota+'</p></div>';setShare()}
function renderCompare(){setShare();if(!ready(['employee-inps','municipal','coef','pension','region'])||(!window.DUECONTI_REGIONS_2026.regioni.find(x=>x.nome===$('#region').value)?.aliquotePerScaglione&&!ready(['regional']))){$('#result').innerHTML='';return}const r=calc.confronto({dipendente:{ral:num('ral'),mesi:Number($('#months')?.value||13),inpsRate:num('employee-inps'),regionalRate:num('regional'),municipalRate:num('municipal'),regione:$('#region')?.value},coefficiente:num('coef'),aliquota:Number($('#taxrate')?.value||15),contributiRate:num('pension'),costiPiva:num('piva-costs'),tfrAnnui:num('employee-tfr'),ferieMalattiaAnnue:num('employee-leave'),welfareAnnui:num('employee-welfare')},cfg,window.DUECONTI_REGIONS_2026);$('#result').innerHTML='<div class="result"><span class="tag">Pareggio teorico · '+cfg.annoRiferimento+'</span><strong class="big">'+eur(r.pareggioFatturato)+' fatturato annuo</strong><p>Fatturato P.IVA stimato per uguagliare il netto e i benefit annui inseriti: '+eur(r.obiettivoAnnuale)+'.</p><p>Valori annui inseriti: TFR '+eur(r.tfrAnnui)+', ferie/malattia '+eur(r.ferieMalattiaAnnue)+', welfare '+eur(r.welfareAnnui)+'.</p><div class="stats"><div class="stat"><small>Netto dipendente stimato</small><b>'+eur(r.dipendente.netto)+'</b></div><div class="stat"><small>Fatturato P.IVA di pareggio</small><b>'+eur(r.pareggioFatturato)+'</b></div></div><p class="hint">'+r.nota+'</p></div>';setShare()}

function renderAuto(){setShare();if(!ready(['auto-km','auto-years','auto-consumption','auto-price'])){$('#auto-result').innerHTML='';return}const r=calc.costoAuto({kmAnnui:num('auto-km'),anni:num('auto-years'),consumoPer100:num('auto-consumption'),prezzoEnergia:num('auto-price'),assicurazione:num('auto-insurance'),bollo:num('auto-tax'),manutenzione:num('auto-maintenance'),altriCosti:num('auto-other')});$('#auto-result').innerHTML='<div class="result"><strong class="big">'+eur(r.costoAnnuale)+' / anno</strong><div class="stats"><div class="stat"><small>Costo totale nel periodo</small><b>'+eur(r.costoTotale)+'</b></div><div class="stat"><small>Costo per km</small><b>'+ (r.costoPerKm===null?'—':eur(r.costoPerKm))+'</b></div></div><p class="hint">'+r.nota+'</p></div>'}
function renderProjection(){setShare();if(!ready(['initial-capital','monthly-saving','annual-return','saving-growth','projection-years'])){$('#projection-result').innerHTML='';return}const rows=calc.proiezione({capitaleIniziale:num('initial-capital'),versamentoMensile:num('monthly-saving'),rendimentoAnnuale:Number($('#annual-return').value),crescitaVersamento:Number($('#saving-growth').value),anni:num('projection-years')});const last=rows[rows.length-1];$('#projection-result').innerHTML='<div class="result"><strong class="big">'+eur(last.capitale)+' dopo '+last.anno+' anni</strong><div class="stats"><div class="stat"><small>Versamenti cumulati</small><b>'+eur(last.versamentiCumulati)+'</b></div><div class="stat"><small>Capitale iniziale</small><b>'+eur(num('initial-capital'))+'</b></div></div><div class="table-wrap"><table><thead><tr><th>Anno</th><th>Capitale stimato</th><th>Versamenti cumulati</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+x.anno+'</td><td>'+eur(x.capitale)+'</td><td>'+eur(x.versamentiCumulati)+'</td></tr>').join('')+'</tbody></table></div><p class="hint">Formula: capitale anno = capitale precedente × (1 + rendimento annuo) + versamenti dell’anno. Versamenti considerati a fine anno. Rendimento ipotetico, non garantito.</p></div>'}

document.addEventListener('DOMContentLoaded',()=>{
 if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
 const toggle=$('#menu-toggle'),mobile=$('#mobile-nav');toggle?.addEventListener('click',()=>{const open=mobile.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Chiudi il menu':'Apri il menu')});const current=location.pathname.split('/').pop()||'index.html';document.querySelectorAll('.nav-links a,.mobile-nav a').forEach(a=>{if(a.getAttribute('href')===current)a.setAttribute('aria-current','page')});if(current==='bivio-vita.html'){const main=document.querySelector('main');const headings=[...main.querySelectorAll('h2')].filter(h=>/^\s*[1-6]\\./.test(h.textContent));if(headings.length){const index=document.createElement('nav');index.className='tool-index';index.setAttribute('aria-label','Sezioni del simulatore');const label=document.createElement('strong');label.textContent='Vai direttamente a';const links=document.createElement('div');links.className='tool-index-links';headings.forEach((h,i)=>{const id='bivio-section-'+(i+1);h.id=id;const a=document.createElement('a');a.href='#'+id;a.textContent=h.textContent.replace(/^\s*[1-6]\\.\s*/,'').trim();links.append(a)});index.append(label,links);const notice=main.querySelector('.notice');if(notice)notice.insertAdjacentElement('afterend',index);else main.querySelector('h1')?.insertAdjacentElement('afterend',index)}}
 const affiliateCfg=window.DUECONTI_AFFILIATES;document.querySelectorAll('[data-affiliate-slot]').forEach(slot=>{const partner=affiliateCfg?.placements?.[slot.dataset.affiliateSlot];if(!partner||partner.active!==true||typeof partner.url!=='string'||!/^https:\/\//i.test(partner.url)||!partner.name?.trim()||!partner.description?.trim()){slot.remove();return;}const box=document.createElement('aside');box.className='article affiliate-box';const title=document.createElement('h2');title.textContent=partner.name;const desc=document.createElement('p');desc.textContent=partner.description;const note=document.createElement('p');note.className='hint';note.textContent=affiliateCfg.disclosure||'Link promozionale / affiliazione: verifica sempre condizioni e fogli informativi ufficiali.';const link=document.createElement('a');link.href=partner.url;link.target='_blank';link.rel=affiliateCfg.regole?.rel||'sponsored nofollow noopener';link.className='btn secondary';link.textContent=partner.cta||'Scopri il servizio';box.append(title,desc,note,link);slot.replaceWith(box);});
 const yearNote=document.createElement('p');yearNote.className='notice year-transition';yearNote.textContent='Riferimento fiscale e dati di base: 2026. Il passaggio al 2027 sarà recepito dopo la pubblicazione e la verifica delle nuove norme e dei dataset ufficiali; i valori inseriti da te restano modificabili.';const lead=document.querySelector('main .lead');if(lead&&!document.querySelector('.year-transition'))lead.insertAdjacentElement('afterend',yearNote);
 if(!cfg||!calc)return;
 document.querySelectorAll('#taxrate').forEach(select=>{select.innerHTML=cfg.forfettario.aliquoteImposta.map(x=>'<option value="'+(x.valore*100)+'">'+x.etichetta+'</option>').join('');select.value=String(cfg.forfettario.aliquotaOrdinaria*100)});
 const regionSelect=$('#region');if(regionSelect&&window.DUECONTI_REGIONS_2026){regionSelect.innerHTML='<option value="">Seleziona la regione</option>'+window.DUECONTI_REGIONS_2026.regioni.map(x=>'<option value="'+x.nome+'">'+x.nome+(x.aliquotePerScaglione?' · MEF 2026':' · aliquota manuale')+'</option>').join('')}
 restore();
 const fuel=$('#auto-fuel'),price=$('#auto-price'),priceReference=$('#auto-price-reference'),priceReset=$('#auto-price-reset');if(fuel&&price&&window.DUECONTI_MOBILITY_2026){const m=window.DUECONTI_MOBILITY_2026;const reference=()=>fuel.value==='electric'?{value:m.elettricita.prezzoRiferimento,unit:m.elettricita.unita,date:m.elettricita.periodo,source:m.elettricita.fonte}:({...m.carburanti[fuel.value],date:'01/12/2026'});const paintReference=()=>{const r=reference();if(priceReference)priceReference.textContent='Riferimento '+r.date+' · '+r.source+' · '+(r.value??r.valore)+' '+(r.unit??r.unita);};const params=new URLSearchParams(location.search);if(!params.has('auto-price')&&price.value==='')price.value=String(reference().value??reference().valore);paintReference();fuel.addEventListener('change',()=>{const r=reference();price.value=String(r.value??r.valore);price.dispatchEvent(new Event('input',{bubbles:true}));paintReference()});priceReset?.addEventListener('click',()=>{const r=reference();price.value=String(r.value??r.valore);price.dispatchEvent(new Event('input',{bubbles:true}))});}
 const forms=[['employee-form',renderEmployee],['piva-form',renderPiva],['compare-form',renderCompare],['auto-form',renderAuto],['projection-form',renderProjection]];
 forms.forEach(([id,fn])=>{const form=$('#'+id);if(!form)return;form.addEventListener('submit',e=>{e.preventDefault();fn()});form.querySelectorAll('input,select').forEach(el=>{el.addEventListener('input',()=>{if(el.type==='range'){const field=$('#'+el.id.replace(/-range$/,''));if(field)field.value=el.value}if(el.type!=='submit')fn()});el.addEventListener('change',fn)});fn()});
  const toolPresets={
 salary25:{ral:25000,months:13},salary35:{ral:35000,months:14},
 piva30:{revenue:30000,other:2000},piva50:{revenue:50000,other:3500},piva70:{revenue:70000,other:5000},
 compare30:{ral:30000,'piva-costs':4000,'employee-leave':0,'employee-welfare':0},compare40:{ral:40000,'piva-costs':6000,'employee-leave':0,'employee-welfare':0},
 carpetrol:{'auto-km':12000,'auto-years':5,'auto-fuel':'benzina','auto-consumption':6.5,'auto-price':1.8,'auto-insurance':650,'auto-tax':220,'auto-maintenance':400,'auto-other':100},
 carelectric:{'auto-km':10000,'auto-years':5,'auto-fuel':'electric','auto-consumption':17,'auto-price':0.30,'auto-insurance':700,'auto-tax':0,'auto-maintenance':300,'auto-other':100},
 save100:{'initial-capital':1000,'monthly-saving':100,'annual-return':2,'saving-growth':0,'projection-years':10},
 save200:{'initial-capital':5000,'monthly-saving':200,'annual-return':2,'saving-growth':1,'projection-years':20},
 save500:{'initial-capital':10000,'monthly-saving':500,'annual-return':2,'saving-growth':1,'projection-years':20}
 };
 document.querySelectorAll('[data-tool-preset]').forEach(button=>button.addEventListener('click',()=>{
  const preset=toolPresets[button.dataset.toolPreset];if(!preset)return;
  Object.entries(preset).forEach(([id,value])=>{const field=$('#'+id);if(!field)return;field.value=String(value);field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));});
  button.textContent='Esempio caricato ✓';
 }));
[['ral','ral-range'],['revenue','revenue-range']].forEach(([id,rid])=>{const field=$('#'+id),range=$('#'+rid);if(field&&range){range.value=field.value;range.addEventListener('input',()=>{field.value=range.value;field.dispatchEvent(new Event('input'))})}});
 const form=$('form.panel'),shareBox=$('#share');if(form&&shareBox)form.insertAdjacentElement('beforebegin',shareBox);if(shareBox){const summary=document.createElement('button');summary.type='button';summary.className='btn secondary';summary.textContent='Copia riepilogo';summary.addEventListener('click',async()=>{const resultNode=document.querySelector('form.panel [aria-live="polite"]');const heading=$('h1')?.textContent||'Simulazione DueConti';const text='DueConti · '+heading+'\n'+(resultNode?.innerText||'Completa i dati per ottenere il risultato.')+'\nSimulazione indicativa basata sui parametri inseriti; non è consulenza personalizzata.';try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);else throw new Error('Clipboard non disponibile');summary.textContent='Riepilogo copiato'}catch{const area=document.createElement('textarea');area.value=text;document.body.appendChild(area);area.select();try{document.execCommand('copy');summary.textContent='Riepilogo copiato'}catch{summary.textContent='Seleziona il risultato e copialo'}area.remove()}});shareBox.append(summary);const print=document.createElement('button');print.type='button';print.className='btn secondary';print.textContent='Stampa / salva PDF';print.addEventListener('click',()=>window.print());shareBox.append(print)} const copy=$('#copy-link');copy?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#share-link').value);copy.textContent='Link copiato'}catch{$('#share-link').select()}});

});

/* Navigazione interna: pulsante Indietro persistente tra le pagine DueConti */
document.addEventListener('DOMContentLoaded',()=>{
  const KEY='dueconti-internal-history-v1';
  const current=()=>location.pathname+location.search;
  const read=()=>{try{const value=JSON.parse(sessionStorage.getItem(KEY)||'[]');return Array.isArray(value)?value.filter(x=>typeof x==='string'):[]}catch{return []}};
  const write=items=>{try{sessionStorage.setItem(KEY,JSON.stringify(items.slice(-40)))}catch{}};
  const homeFallback=()=>{
    const file=location.pathname.split('/').pop()||'index.html';
    if(file.startsWith('dettagli-'))return file.replace(/^dettagli-/,'');
    if(file.startsWith('guida-'))return 'guide.html';
    return 'index.html';
  };
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href]');
    if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.target==='_blank'||link.hasAttribute('download'))return;
    let destination;try{destination=new URL(link.href,location.href)}catch{return}
    if(destination.origin!==location.origin)return;
    const next=destination.pathname+destination.search;
    const here=current();
    if(next===here||destination.pathname===location.pathname)return;
    const stack=read();
    if(stack[stack.length-1]!==here){stack.push(here);write(stack)}
  },true);
  const button=document.createElement('button');
  button.type='button';
  button.className='dueconti-back';
  button.innerHTML='<span aria-hidden="true">←</span><span>Indietro</span>';
  button.setAttribute('aria-label','Torna alla pagina interna visitata in precedenza');
  button.addEventListener('click',()=>{
    const here=current();
    const stack=read();
    let previous='';
    while(stack.length&&!previous){const candidate=stack.pop();if(candidate!==here)previous=candidate}
    write(stack);
    if(previous){location.assign(previous);return}
    const fallback=homeFallback();
    if(location.pathname.split('/').pop()!==fallback){location.assign(fallback);return}
    location.assign('index.html');
  });
  const header=document.querySelector('.site-header');
  if(header)header.append(button);
  else document.body.append(button);
});

})();