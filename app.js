(()=>{'use strict';
const $=s=>document.querySelector(s),eur=n=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(Number.isFinite(n)?n:0),num=id=>Math.max(0,Number($('#'+id)?.value||0)),fmt=n=>new Intl.NumberFormat('it-IT',{maximumFractionDigits:2}).format(n);
const cfg=window.DUECONTI_TAX_2026,calc=window.DUECONTI_CALC;
const ready=ids=>ids.every(id=>$('#'+id)&&$('#'+id).value!=='');
function restore(){const p=new URLSearchParams(location.search);document.querySelectorAll('form input,form select').forEach(el=>{if(el.id&&p.has(el.id))el.value=p.get(el.id)});document.querySelectorAll('input[type=range]').forEach(r=>{const target=$('#'+r.id.replace(/-range$/,''));if(target)r.value=target.value})}
function renderEmployee(){if(!ready(['inps','municipal','region'])||(!window.DUECONTI_REGIONS_2026.regioni.find(x=>x.nome===$('#region').value)?.aliquotePerScaglione&&!ready(['regional']))){$('#result').innerHTML='';return}const r=calc.dipendente({ral:num('ral'),mesi:Number($('#months')?.value||13),inpsRate:num('inps'),regionalRate:num('regional'),municipalRate:num('municipal'),regione:$('#region')?.value},cfg,window.DUECONTI_REGIONS_2026);const total=Math.max(0,r.contributi+r.irpefNetta+r.addizionaleRegionale+r.addizionaleComunale+r.netto);const pct=v=>total?Math.max(0,v)/total*100:0;const items=[['Netto',r.netto,'#2868c7'],['INPS',r.contributi,'#8a98ad'],['IRPEF dopo le detrazioni',r.irpefNetta,'#e29a37'],['Addizionali',r.addizionaleRegionale+r.addizionaleComunale,'#b17acb']];$('#result').innerHTML='<div class="result"><span class="tag">Stima 2026 · valori da verificare</span><strong class="big">'+eur(r.nettoMensile)+' netti medi / mese</strong><div class="stats"><div class="stat"><small>Netto annuo stimato</small><b>'+eur(r.netto)+'</b></div><div class="stat"><small>Contributi INPS inseriti</small><b>'+eur(r.contributi)+'</b></div><div class="stat"><small>IRPEF dopo le detrazioni</small><b>'+eur(r.irpefNetta)+'</b></div><div class="stat"><small>Detrazioni da lavoro</small><b>'+eur(r.detrazioniLavoro.totale)+'</b></div></div><h3>Dove va lo stipendio lordo</h3><div class="salary-breakdown">'+items.map(x=>'<span style="width:'+pct(x[1])+'%;background:'+x[2]+'" title="'+x[0]+'"></span>').join('')+'</div><div class="salary-legend">'+items.map(x=>'<span><i style="background:'+x[2]+'"></i>'+x[0]+': '+eur(x[1])+'</span>').join('')+'</div><p class="hint">Il netto mensile è una media annua divisa per '+r.mesi+' mensilità. Non è il cedolino di ogni singolo mese. '+r.nota+'</p></div>'}
function renderPiva(){if(!ready(['coef','pension'])){$('#result').innerHTML='';return}const r=calc.forfettario({fatturato:num('revenue'),coefficiente:num('coef'),aliquota:Number($('#taxrate')?.value||15),contributiRate:num('pension'),tipoPrevidenza:$('#pension-type')?.value,riduzione35:$('#pension-reduction')?.checked,anzianita:$('#pension-history')?.value,costi:num('other')});const total=r.contributi+r.imposta;$('#result').innerHTML='<div class="result"><span class="tag">Stima 2026 · valori da verificare</span><strong class="big">'+eur(r.disponibileMensile)+' disponibili medi / mese</strong><div class="stats"><div class="stat"><small>Disponibile annuo</small><b>'+eur(r.disponibile)+'</b></div><div class="stat"><small>Tasse + contributi annui</small><b>'+eur(total)+'</b></div><div class="stat"><small>Contributi stimati</small><b>'+eur(r.contributi)+'</b></div><div class="stat"><small>Imposta stimata</small><b>'+eur(r.imposta)+'</b></div></div><div class="f24-saving"><strong>Da mettere da parte ogni mese</strong><b>'+eur(r.accantonamentoMensileF24)+'</b><p>È una media mensile, non l’importo di ogni F24. Per conoscere saldo e acconti servono anche i pagamenti già fatti e la dichiarazione precedente.</p></div>'+(r.contributiInfo?'<p class="hint">Contributo minimo INPS considerato: '+eur(r.contributiInfo.minimo)+'. Limite massimo considerato: '+eur(r.contributiInfo.massimale)+' di reddito. '+(r.contributiInfo.agevolazione?'È stata applicata la riduzione del 35% selezionata.':'')+'</p>':'')+'<p class="hint">Reddito calcolato: '+eur(r.reddito)+'. '+r.nota+' Le regole della tua posizione possono richiedere altri aggiustamenti.</p></div>'}
function renderCompare(){if(!ready(['employee-inps','municipal','coef','pension','region'])||(!window.DUECONTI_REGIONS_2026.regioni.find(x=>x.nome===$('#region').value)?.aliquotePerScaglione&&!ready(['regional']))){$('#result').innerHTML='';return}const r=calc.confronto({dipendente:{ral:num('ral'),mesi:Number($('#months')?.value||13),inpsRate:num('employee-inps'),regionalRate:num('regional'),municipalRate:num('municipal'),regione:$('#region')?.value},coefficiente:num('coef'),aliquota:Number($('#taxrate')?.value||15),contributiRate:num('pension'),tipoPrevidenza:$('#pension-type')?.value,riduzione35:$('#pension-reduction')?.checked,anzianita:$('#pension-history')?.value,costiPiva:num('piva-costs'),tfrAnnui:num('employee-tfr'),ferieMalattiaAnnue:num('employee-leave'),welfareAnnui:num('employee-welfare')},cfg,window.DUECONTI_REGIONS_2026);const max=Math.max(1,r.obiettivoAnnuale,r.dipendente.netto);$('#result').innerHTML='<div class="result"><span class="tag">Confronto 2026 · stima</span><strong class="big">Per pareggiare servono '+eur(r.pareggioFatturato)+' di fatturato annuo</strong><div class="compare-bars"><div><strong>Dipendente</strong><span style="width:'+(r.dipendente.netto/max*100)+'%"></span><b>'+eur(r.dipendente.netto)+'</b></div><div><strong>Obiettivo P.IVA</strong><span style="width:'+(r.obiettivoAnnuale/max*100)+'%"></span><b>'+eur(r.obiettivoAnnuale)+'</b></div></div><p>Per confrontare il lavoro autonomo con il tuo stipendio, il calcolo considera anche TFR e valore di ferie, malattia e benefit che hai inserito.</p><div class="stats"><div class="stat"><small>Netto dipendente stimato</small><b>'+eur(r.dipendente.netto)+'</b></div><div class="stat"><small>Fatturato P.IVA necessario</small><b>'+eur(r.pareggioFatturato)+'</b></div><div class="stat"><small>Soldi che restano con P.IVA</small><b>'+eur(r.pivaAlPareggio.disponibile)+'</b></div><div class="stat"><small>Tasse e contributi P.IVA</small><b>'+eur(r.pivaAlPareggio.imposta+r.pivaAlPareggio.contributi)+'</b></div></div><p class="hint">'+r.nota+'</p></div>'}
function renderAuto(){;if(!ready(['auto-km','auto-years','auto-consumption','auto-price'])){$('#auto-result').innerHTML='';return}const r=calc.costoAuto({kmAnnui:num('auto-km'),anni:num('auto-years'),consumoPer100:num('auto-consumption'),prezzoEnergia:num('auto-price'),assicurazione:num('auto-insurance'),bollo:num('auto-tax'),manutenzione:num('auto-maintenance'),altriCosti:num('auto-other'),costoAcquisto:num('auto-purchase'),rataMensile:num('auto-installment')});$('#auto-result').innerHTML='<div class="result"><strong class="big">'+eur(r.costoAnnuale)+' / anno</strong><div class="stats"><div class="stat"><small>Costo totale nel periodo</small><b>'+eur(r.costoTotale)+'</b></div><div class="stat"><small>Prezzo iniziale</small><b>'+eur(r.costoAcquisto)+'</b></div><div class="stat"><small>Rate nel periodo</small><b>'+eur(r.costoRate)+'</b></div><div class="stat"><small>Costo per km</small><b>'+ (r.costoPerKm===null?'—':eur(r.costoPerKm))+'</b></div></div><p class="hint">'+r.nota+'</p></div>'}
function renderProjection(){if(!ready(['initial-capital','monthly-saving','annual-return','saving-growth','projection-years','inflation-rate'])){$('#projection-result').innerHTML='';return}const rows=calc.proiezione({capitaleIniziale:num('initial-capital'),versamentoMensile:num('monthly-saving'),rendimentoAnnuale:Number($('#annual-return').value),crescitaVersamento:Number($('#saving-growth').value),anni:num('projection-years')});const inflation=Number($('#inflation-rate').value)/100;const last=rows[rows.length-1];const invested=Number(num('initial-capital'))+last.versamentiCumulati;const real=last.capitale/Math.pow(1+inflation,last.anno);const max=Math.max(1,...rows.map(x=>x.capitale));const points=key=>rows.map((x,i)=>((i/(rows.length-1))*560+20).toFixed(1)+','+(180-(x[key]/max)*150).toFixed(1)).join(' ');const stagnant=rows.map((x,i)=>({anno:x.anno,capitale:num('initial-capital')+x.versamentiCumulati}));const pStagnant=stagnant.map((x,i)=>((i/(rows.length-1))*560+20).toFixed(1)+','+(180-(x.capitale/max)*150).toFixed(1)).join(' ');const pReal=rows.map((x,i)=>((i/(rows.length-1))*560+20).toFixed(1)+','+(180-(x.capitale/Math.pow(1+inflation,x.anno)/max)*150).toFixed(1)).join(' ');$('#projection-result').innerHTML='<div class="result"><strong class="big">'+eur(last.capitale)+' dopo '+last.anno+' anni</strong><div class="projection-legend"><span>Risparmi con crescita</span><span>Soldi messi da parte senza crescita</span><span>Valore considerando l’aumento dei prezzi</span></div><svg class="projection-chart" viewBox="0 0 600 205" role="img" aria-label="Grafico dei risparmi nel tempo"><line x1="20" y1="180" x2="580" y2="180" stroke="currentColor" opacity=".25"/><polyline points="'+pStagnant+'" fill="none" stroke="#8a98ad" stroke-width="3"/><polyline points="'+pReal+'" fill="none" stroke="#e29a37" stroke-width="3"/><polyline points="'+points('capitale')+'" fill="none" stroke="#2868c7" stroke-width="4"/><text x="20" y="200" font-size="11" fill="currentColor">Oggi</text><text x="580" y="200" text-anchor="end" font-size="11" fill="currentColor">'+last.anno+' anni</text></svg><div class="stats"><div class="stat"><small>Soldi messi da parte</small><b>'+eur(invested)+'</b></div><div class="stat"><small>Interessi stimati</small><b>'+eur(last.capitale-invested)+'</b></div><div class="stat"><small>Valore considerando i prezzi</small><b>'+eur(real)+'</b></div></div><div class="table-wrap"><table><thead><tr><th>Anno</th><th>Con crescita</th><th>Senza crescita</th><th>Valore di oggi</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+x.anno+'</td><td>'+eur(x.capitale)+'</td><td>'+eur(num('initial-capital')+x.versamentiCumulati)+'</td><td>'+eur(x.capitale/Math.pow(1+inflation,x.anno))+'</td></tr>').join('')+'</tbody></table></div><p class="hint">Sono esempi basati sulle percentuali che hai inserito. Il rendimento non è garantito e i prezzi futuri possono cambiare.</p></div>'}

document.addEventListener('DOMContentLoaded',()=>{
 if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
 const toggle=$('#menu-toggle'),mobile=$('#mobile-nav');toggle?.addEventListener('click',()=>{const open=mobile.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Chiudi il menu':'Apri il menu')});const current=location.pathname.split('/').pop()||'index.html';document.querySelectorAll('.nav-links a,.mobile-nav a').forEach(a=>{if(a.getAttribute('href')===current)a.setAttribute('aria-current','page')});if(current==='bivio-vita.html'){const main=document.querySelector('main');const headings=[...main.querySelectorAll('h2')].filter(h=>/^\s*[1-6]\\./.test(h.textContent));if(headings.length){const index=document.createElement('nav');index.className='tool-index';index.setAttribute('aria-label','Sezioni del simulatore');const label=document.createElement('strong');label.textContent='Vai direttamente a';const links=document.createElement('div');links.className='tool-index-links';headings.forEach((h,i)=>{const id='bivio-section-'+(i+1);h.id=id;const a=document.createElement('a');a.href='#'+id;a.textContent=h.textContent.replace(/^\s*[1-6]\\.\s*/,'').trim();links.append(a)});index.append(label,links);const notice=main.querySelector('.notice');if(notice)notice.insertAdjacentElement('afterend',index);else main.querySelector('h1')?.insertAdjacentElement('afterend',index)}}
 const affiliateCfg=window.DUECONTI_AFFILIATES;document.querySelectorAll('[data-affiliate-slot]').forEach(slot=>{const partner=affiliateCfg?.placements?.[slot.dataset.affiliateSlot];if(!partner||partner.active!==true||typeof partner.url!=='string'||!/^https:\/\//i.test(partner.url)||!partner.name?.trim()||!partner.description?.trim()){slot.remove();return;}const box=document.createElement('aside');box.className='article affiliate-box';const title=document.createElement('h2');title.textContent=partner.name;const desc=document.createElement('p');desc.textContent=partner.description;const note=document.createElement('p');note.className='hint';note.textContent=affiliateCfg.disclosure||'Link promozionale / affiliazione: verifica sempre condizioni e fogli informativi ufficiali.';const link=document.createElement('a');link.href=partner.url;link.target='_blank';link.rel=affiliateCfg.regole?.rel||'sponsored nofollow noopener';link.className='btn secondary';link.textContent=partner.cta||'Scopri il servizio';box.append(title,desc,note,link);slot.replaceWith(box);});
 // Nessun banner informativo automatico sull'anno fiscale: il riferimento resta nei contenuti e nella metodologia.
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


 document.querySelectorAll('#pension-type').forEach(select=>select.addEventListener('change',()=>{
  const data=window.DUECONTI_TAX_2026?.previdenza||{};let rate=null;
  if(select.value==='gestione-separata')rate=data.gestioneSeparata?.nonAssicuratiNonPensionati;
  if(select.value==='artigiani')rate=data.artigianiCommercianti?.artigiani;
  if(select.value==='commercianti')rate=data.artigianiCommercianti?.commercianti;
  const reduction=select.closest('form')?.querySelector('#pension-reduction')?.checked;
  if(rate!==null&&rate!==undefined){const field=select.closest('form')?.querySelector('#pension');if(field){field.value=String((rate*100).toFixed(2));field.dispatchEvent(new Event('input',{bubbles:true}));}}
 }));
 document.querySelectorAll('#pension-reduction').forEach(box=>box.addEventListener('change',()=>{const select=box.closest('form')?.querySelector('#pension-type');select?.dispatchEvent(new Event('change',{bubbles:true}));}));

 document.querySelectorAll('[data-reset-form]').forEach(button=>button.addEventListener('click',()=>{const form=button.closest('form');if(!form)return;form.reset();form.querySelectorAll('input,select,textarea').forEach(field=>{field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));});}));
 document.querySelectorAll('[data-tool-preset]').forEach(button=>button.addEventListener('click',()=>{
  const preset=toolPresets[button.dataset.toolPreset];if(!preset)return;
  Object.entries(preset).forEach(([id,value])=>{const field=$('#'+id);if(!field)return;field.value=String(value);field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));});
  button.textContent='Esempio caricato ✓';
 }));
[['ral','ral-range'],['revenue','revenue-range']].forEach(([id,rid])=>{const field=$('#'+id),range=$('#'+rid);if(field&&range){range.value=field.value;range.addEventListener('input',()=>{field.value=range.value;field.dispatchEvent(new Event('input'))})}});


});

/* Apertura pulita delle pagine e ritorno alla pagina visitata prima */
document.addEventListener('DOMContentLoaded',()=>{
  const KEY='dueconti-internal-history-v2';
  const pageFile=location.pathname.split('/').pop()||'index.html';
  const isHome=pageFile==='index.html'||pageFile==='';
  const current=()=>location.pathname+location.search;
  const read=()=>{try{const value=JSON.parse(sessionStorage.getItem(KEY)||'[]');return Array.isArray(value)?value.filter(x=>typeof x==='string'):[]}catch{return []}};
  const write=items=>{try{sessionStorage.setItem(KEY,JSON.stringify(items.slice(-50)))}catch{}};
  if(!isHome){
    document.body.classList.add('dedicated-mode');
    if('scrollRestoration'in history)history.scrollRestoration='manual';
    window.scrollTo(0,0);
    requestAnimationFrame(()=>window.scrollTo(0,0));
    const button=document.createElement('button');
    button.type='button';button.className='dueconti-back';
    button.innerHTML='<span aria-hidden="true">←</span><span>Indietro</span>';
    button.setAttribute('aria-label','Torna alla pagina visitata prima');
    button.addEventListener('click',()=>{
      const here=current(),stack=read();let previous='';
      while(stack.length&&!previous){const candidate=stack.pop();if(candidate!==here)previous=candidate}
      write(stack);location.assign(previous||'index.html');
    });
    document.body.append(button);
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href]');
    if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.target==='_blank'||link.hasAttribute('download'))return;
    let destination;try{destination=new URL(link.href,location.href)}catch{return}
    if(destination.origin!==location.origin)return;
    const next=destination.pathname+destination.search,here=current();
    if(next===here||destination.pathname===location.pathname)return;
    const stack=read();if(stack[stack.length-1]!==here){stack.push(here);write(stack)}
  },true);
});


/* Intestazione e condivisione comuni per le sette funzioni */
document.addEventListener('DOMContentLoaded',()=>{
 const file=location.pathname.split('/').pop()||'index.html';
 const toolPages={
  'stipendio-netto.html':'Stima quanto potrebbe arrivarti in busta paga.',
  'partita-iva.html':'Scopri quanto potresti tenere da parte dopo tasse e contributi.',
  'confronto.html':'Confronta quanto ti resta nelle due possibilità di lavoro.',
  'mobilita.html':'Calcola separatamente spese di auto, casa e università.',
  'proiezioni.html':'Guarda come potrebbero cambiare i tuoi risparmi nel tempo.',
  'bivio-vita.html':'Metti a confronto due scelte e i loro costi nel tempo.'
 };
 const links='<a href="stipendio-netto.html">Netto in busta</a><a href="partita-iva.html">Forfettario &amp; F24</a><a href="confronto.html">Dipendente vs P.IVA</a><a href="mobilita.html">Auto, casa &amp; atenei</a><a href="proiezioni.html">Futuro 1–20 anni</a><a href="bivio-vita.html">Scelte &amp; bivi</a><a href="guide.html">Guide &amp; fonti</a>';
 document.querySelectorAll('.site-header .nav-links,.site-header .mobile-nav').forEach(nav=>{nav.innerHTML=links;});
 if(!toolPages[file])return;
 const main=document.querySelector('main.page');const h1=main?.querySelector('h1');if(!main||!h1)return;
 const intro=document.createElement('section');intro.className='tool-intro';
 intro.innerHTML='<div class="tool-year"><strong>Valori di riferimento 2026</strong><span>Il 2027 sarà aggiornato quando saranno disponibili i nuovi dati ufficiali.</span></div><p>'+toolPages[file]+'</p><div class="tool-share"><button class="btn secondary" type="button" data-copy-link>Copia link</button><button class="btn secondary" type="button" data-copy-summary>Copia riepilogo per WhatsApp</button></div>';
 h1.insertAdjacentElement('afterend',intro);
 const copy=async value=>{try{await navigator.clipboard.writeText(value);return true}catch{return false}};
 intro.querySelector('[data-copy-link]').addEventListener('click',async e=>{const ok=await copy(location.href);e.currentTarget.textContent=ok?'Link copiato ✓':'Copia non disponibile';});
 intro.querySelector('[data-copy-summary]').addEventListener('click',async e=>{const title=h1.textContent.trim();const result=main.querySelector('#result,#projection-result,#auto-result,#fb-result,#ub-result,#bv-result');const details=result?.innerText?.trim()||'Apri il calcolo e inserisci i tuoi dati per vedere il risultato.';const value='DueConti · '+title+'\n'+toolPages[file]+'\n'+details+'\nApri il calcolo: '+location.href;const ok=await copy(value);e.currentTarget.textContent=ok?'Riepilogo copiato ✓':'Copia non disponibile';});
 const preset=main.querySelector('.preset-row');if(preset){const label=preset.querySelector('strong');if(label)label.textContent='Prova subito con un clic:';}
});

})();