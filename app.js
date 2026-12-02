(()=>{'use strict';
const $=s=>document.querySelector(s),eur=n=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(Number.isFinite(n)?n:0),num=id=>Math.max(0,Number($('#'+id)?.value||0)),fmt=n=>new Intl.NumberFormat('it-IT',{maximumFractionDigits:2}).format(n);
const cfg=window.DUECONTI_TAX_2026,calc=window.DUECONTI_CALC;
const ready=ids=>ids.every(id=>$('#'+id)&&$('#'+id).value!=='');
function restore(){const p=new URLSearchParams(location.search);document.querySelectorAll('form input,form select').forEach(el=>{if(el.id&&p.has(el.id))el.value=p.get(el.id)});document.querySelectorAll('input[type=range]').forEach(r=>{const target=$('#'+r.id.replace(/-range$/,''));if(target)r.value=target.value})}
function renderEmployee(){if(!ready(['inps','municipal','region'])||(!window.DUECONTI_REGIONS_2026.regioni.find(x=>x.nome===$('#region').value)?.aliquotePerScaglione&&!ready(['regional']))){$('#result').innerHTML='<p class="hint">Per vedere il risultato, apri “Altri dati per un calcolo più preciso” e inserisci contributi e dati del tuo Comune e della tua Regione. Non inventiamo le aliquote mancanti.</p>';return}const r=calc.dipendente({ral:num('ral'),mesi:Number($('#months')?.value||13),inpsRate:num('inps'),regionalRate:num('regional'),municipalRate:num('municipal'),regione:$('#region')?.value},cfg,window.DUECONTI_REGIONS_2026);const total=Math.max(0,r.contributi+r.irpefNetta+r.addizionaleRegionale+r.addizionaleComunale+r.netto);const pct=v=>total?Math.max(0,v)/total*100:0;const items=[['Netto',r.netto,'#2868c7'],['INPS',r.contributi,'#8a98ad'],['IRPEF dopo le detrazioni',r.irpefNetta,'#e29a37'],['Addizionali',r.addizionaleRegionale+r.addizionaleComunale,'#b17acb']];$('#result').innerHTML='<div class="result"><span class="tag">Stima 2026 · valori da verificare</span><strong class="big">'+eur(r.nettoMensile)+' netti medi / mese</strong><div class="stats"><div class="stat"><small>Netto annuo stimato</small><b>'+eur(r.netto)+'</b></div><div class="stat"><small>Contributi INPS inseriti</small><b>'+eur(r.contributi)+'</b></div><div class="stat"><small>IRPEF dopo le detrazioni</small><b>'+eur(r.irpefNetta)+'</b></div><div class="stat"><small>Detrazioni da lavoro</small><b>'+eur(r.detrazioniLavoro.totale)+'</b></div><div class="stat"><small>Somma aggiuntiva cuneo fiscale stimata</small><b>'+eur(r.sommaCuneo)+'</b></div>'+(r.detrazioneRegionale>0?'<div class="stat"><small>Detrazione addizionale regionale Lazio</small><b>'+eur(r.detrazioneRegionale)+'</b></div>':'')+'</div><h3>Dove va lo stipendio lordo</h3><div class="salary-breakdown">'+items.map(x=>'<span style="width:'+pct(x[1])+'%;background:'+x[2]+'" title="'+x[0]+'"></span>').join('')+'</div><div class="salary-legend">'+items.map(x=>'<span><i style="background:'+x[2]+'"></i>'+x[0]+': '+eur(x[1])+'</span>').join('')+'</div><p class="hint">Il netto mensile è una media annua divisa per '+r.mesi+' mensilità. Non è il cedolino di ogni singolo mese. '+r.nota+'</p></div>'}
function renderPiva(){if(!ready(['coef','pension'])){$('#result').innerHTML='<p class="hint">Per completare il calcolo, apri “Altri dati per un calcolo più preciso” e inserisci la percentuale della tua attività e quella dei contributi. Puoi controllarle nei documenti della tua attività o con il tuo ente previdenziale.</p>';return}const r=calc.forfettario({fatturato:num('revenue'),coefficiente:num('coef'),aliquota:Number($('#taxrate')?.value||15),contributiRate:num('pension'),tipoPrevidenza:$('#pension-type')?.value,riduzione35:$('#pension-reduction')?.checked,anzianita:$('#pension-history')?.value,costi:num('other')});const total=r.contributi+r.imposta,revenue=num('revenue'),limitNote=revenue>100000?'<p class="notice warning"><strong>Attenzione:</strong> oltre 100.000 € di ricavi/compensi il regime forfettario cessa nello stesso anno. Questo strumento non calcola il passaggio al regime ordinario.</p>':revenue>85000?'<p class="notice warning"><strong>Attenzione:</strong> oltre 85.000 € e fino a 100.000 € devi verificare le regole di permanenza e l’eventuale uscita dall’anno successivo. Il calcolo non verifica tutti i requisiti.</p>':'';$('#result').innerHTML='<div class="result"><span class="tag">Stima 2026 · valori da verificare</span><strong class="big">'+eur(r.disponibileMensile)+' disponibili medi / mese</strong><div class="stats"><div class="stat"><small>Disponibile annuo</small><b>'+eur(r.disponibile)+'</b></div><div class="stat"><small>Tasse + contributi annui</small><b>'+eur(total)+'</b></div><div class="stat"><small>Contributi stimati</small><b>'+eur(r.contributi)+'</b></div><div class="stat"><small>Imposta stimata</small><b>'+eur(r.imposta)+'</b></div></div><div class="f24-saving"><strong>Da mettere da parte ogni mese</strong><b>'+eur(r.accantonamentoMensileF24)+'</b><p>È una media mensile, non l’importo di ogni F24. Per conoscere saldo e acconti servono anche i pagamenti già fatti e la dichiarazione precedente.</p></div>'+(r.contributiInfo?'<p class="hint">Contributo minimo INPS considerato: '+eur(r.contributiInfo.minimo)+'. Limite massimo considerato: '+eur(r.contributiInfo.massimale)+' di reddito. '+(r.contributiInfo.agevolazione?'È stata applicata la riduzione del 35% selezionata.':'')+' Per le scadenze aggiornate consulta la pagina INPS e il Cassetto previdenziale: le rate e gli importi possono essere aggiornati. Le quote oltre il minimo seguono le scadenze delle imposte.</p>':'')+limitNote+'<p class="hint">Reddito calcolato: '+eur(r.reddito)+'. '+r.nota+' Le regole della tua posizione possono richiedere altri aggiustamenti.</p></div>'}
function renderCompare(){
 if(!ready(['employee-inps','municipal','coef','pension','region'])||(!window.DUECONTI_REGIONS_2026.regioni.find(x=>x.nome===$('#region').value)?.aliquotePerScaglione&&!ready(['regional']))){$('#result').innerHTML='<p class="hint">Per completare il confronto, apri “Altri dati per un calcolo più preciso” e inserisci trattenute, Comune, Regione e dati della Partita IVA.</p>';return}
 const r=calc.confronto({dipendente:{ral:num('ral'),mesi:Number($('#months')?.value||13),inpsRate:num('employee-inps'),regionalRate:num('regional'),municipalRate:num('municipal'),regione:$('#region')?.value},coefficiente:num('coef'),aliquota:Number($('#taxrate')?.value||15),contributiRate:num('pension'),tipoPrevidenza:$('#pension-type')?.value,riduzione35:$('#pension-reduction')?.checked,anzianita:$('#pension-history')?.value,costiPiva:num('piva-costs'),tfrAnnui:num('employee-tfr'),ferieMalattiaAnnue:num('employee-leave'),welfareAnnui:num('employee-welfare')},cfg,window.DUECONTI_REGIONS_2026);
 const netEmployee=r.dipendente.netto,benefits=r.beneficiAnnui,pivaAtBreakEven=r.pivaAlPareggio.disponibile,requiredTurnover=r.pareggioFatturato;
 const max=Math.max(1,r.obiettivoAnnuale,netEmployee);
 const verdict='Per ottenere un valore economico simile al lavoro dipendente, la Partita IVA dovrebbe fatturare circa '+eur(requiredTurnover)+' all’anno.';
 const html='<div class="result"><span class="tag">Confronto 2026 · stima</span><div class="compare-verdict"><strong>'+verdict+'</strong><p>Il confronto considera il netto in busta e anche TFR, ferie, malattia e benefit valorizzati da te. Non decide quale lavoro sia migliore in assoluto: mostra il fatturato necessario per arrivare a un risultato economico simile.</p></div><div class="compare-summary"><div class="stat"><small>A · Netto annuo da dipendente</small><strong>'+eur(netEmployee)+'</strong></div><div class="stat"><small>B · Disponibile annuo P.IVA al pareggio</small><strong>'+eur(pivaAtBreakEven)+'</strong></div><div class="stat '+(benefits>0?'is-positive':'')+'"><small>Valore extra del dipendente (TFR, ferie e benefit)</small><strong>'+eur(benefits)+'</strong></div></div><div class="compare-bars"><div><strong>Opzione A · Dipendente</strong><span style="width:'+(netEmployee/max*100)+'%"></span><b>'+eur(netEmployee)+'</b></div><div><strong>Opzione B · P.IVA al pareggio</strong><span style="width:'+(pivaAtBreakEven/max*100)+'%"></span><b>'+eur(pivaAtBreakEven)+'</b></div></div><p>Il fatturato non è il guadagno netto: dalla Partita IVA devi ancora coprire spese, contributi e imposte. Il valore di pareggio viene stimato tenendo conto dei dati che hai inserito.</p><div class="stats"><div class="stat"><small>Fatturato annuo P.IVA necessario</small><b>'+eur(requiredTurnover)+'</b></div><div class="stat"><small>Tasse e contributi P.IVA al pareggio</small><b>'+eur(r.pivaAlPareggio.imposta+r.pivaAlPareggio.contributi)+'</b></div><div class="stat"><small>Benefit annui valorizzati</small><b>'+eur(benefits)+'</b></div></div><p class="hint">'+r.nota+'</p></div>';
 $('#result').innerHTML=html;
}
function renderAuto(){;if(!ready(['auto-km','auto-years','auto-consumption','auto-price'])){$('#auto-result').innerHTML='';return}const r=calc.costoAuto({kmAnnui:num('auto-km'),anni:num('auto-years'),consumoPer100:num('auto-consumption'),prezzoEnergia:num('auto-price'),assicurazione:num('auto-insurance'),bollo:num('auto-tax'),manutenzione:num('auto-maintenance'),altriCosti:num('auto-other'),costoAcquisto:num('auto-purchase'),rataMensile:num('auto-installment')});$('#auto-result').innerHTML='<div class="result"><strong class="big">'+eur(r.costoAnnuale)+' / anno</strong><div class="stats"><div class="stat"><small>Costo totale nel periodo</small><b>'+eur(r.costoTotale)+'</b></div><div class="stat"><small>Prezzo iniziale</small><b>'+eur(r.costoAcquisto)+'</b></div><div class="stat"><small>Rate nel periodo</small><b>'+eur(r.costoRate)+'</b></div><div class="stat"><small>Costo per km</small><b>'+ (r.costoPerKm===null?'—':eur(r.costoPerKm))+'</b></div></div><p class="hint">'+r.nota+'</p></div>'}
function renderProjection(){
 if(!ready(['initial-capital','monthly-saving','annual-return','saving-growth','projection-years','inflation-rate'])){$('#projection-result').innerHTML='<p class="hint">Inserisci anche rendimento e aumento dei prezzi nella sezione “Altri dati per un calcolo più preciso”. Se non vuoi ipotizzare una crescita, puoi inserire 0%.</p>';return}
 const rows=calc.proiezione({capitaleIniziale:num('initial-capital'),versamentoMensile:num('monthly-saving'),rendimentoAnnuale:Number($('#annual-return').value),crescitaVersamento:Number($('#saving-growth').value),anni:num('projection-years')});
 const inflation=Number($('#inflation-rate').value)/100;
 const last=rows[rows.length-1];
 const invested=Number(num('initial-capital'))+last.versamentiCumulati;
 const real=last.capitale/Math.pow(1+inflation,last.anno);
 const stagnant=rows.map(x=>({anno:x.anno,capitale:num('initial-capital')+x.versamentiCumulati}));
 const max=Math.max(1,...rows.map((x,i)=>Math.max(x.capitale,stagnant[i].capitale)));
 const points=series=>series.map((x,i)=>((i/(rows.length-1))*560+20).toFixed(1)+','+(180-(x.capitale/max)*150).toFixed(1)).join(' ');
 const diff=last.capitale-stagnant[stagnant.length-1].capitale;
 const verdict=diff>=0?'Con il rendimento ipotizzato avresti circa '+eur(diff)+' in più.':'Senza rendimento, in questo scenario avresti circa '+eur(-diff)+' in più.';
 const html='<div class="result"><span class="tag">Scenario ipotetico · non garantito</span><div class="compare-verdict"><strong>'+verdict+'</strong><p>Il grafico confronta due possibilità: A, risparmiare con il rendimento che hai scelto; B, mettere da parte gli stessi soldi senza rendimento. Non è una previsione certa.</p></div><svg class="projection-chart" viewBox="0 0 600 205" role="img" aria-label="Confronto tra risparmi con rendimento ipotizzato e senza rendimento"><line x1="20" y1="180" x2="580" y2="180" stroke="currentColor" opacity=".25"/><polyline points="'+points(rows.map(x=>({anno:x.anno,capitale:x.capitale})))+'" fill="none" stroke="#3563e9" stroke-width="4"/><polyline points="'+points(stagnant)+'" fill="none" stroke="#f29a38" stroke-width="4"/><text x="20" y="200" font-size="11" fill="currentColor">Oggi</text><text x="580" y="200" text-anchor="end" font-size="11" fill="currentColor">'+last.anno+' anni</text></svg><div class="projection-legend"><span>Opzione A · con rendimento</span><span>Opzione B · senza rendimento</span></div><div class="compare-summary"><div class="stat"><small>Opzione A · con rendimento</small><strong>'+eur(last.capitale)+'</strong></div><div class="stat"><small>Opzione B · senza rendimento</small><strong>'+eur(stagnant[stagnant.length-1].capitale)+'</strong></div><div class="stat '+(diff>=0?'is-positive':'is-negative')+'"><small>Differenza tra le due</small><strong>'+eur(Math.abs(diff))+'</strong></div></div><p>Hai messo da parte '+eur(invested)+'. Il valore stimato al netto dell’aumento dei prezzi sarebbe '+eur(real)+'. È una stima semplificata: tasse, commissioni e andamento reale possono cambiare il risultato.</p><p class="hint">Prova anche un rendimento pari a zero o negativo per vedere quanto il risultato dipende da questa ipotesi. Nessun rendimento è garantito.</p></div>';
 $('#projection-result').innerHTML=html;
}

document.addEventListener('DOMContentLoaded',()=>{
 if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
 const toggle=$('#menu-toggle'),mobile=$('#mobile-nav');toggle?.addEventListener('click',()=>{const open=mobile.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Chiudi il menu':'Apri il menu')});const current=location.pathname.split('/').pop()||'index.html';document.querySelectorAll('.nav-links a,.mobile-nav a').forEach(a=>{if(a.getAttribute('href')===current)a.setAttribute('aria-current','page')});if(current==='bivio-vita.html'){const main=document.querySelector('main');const headings=[...main.querySelectorAll('h2')].filter(h=>/^\s*[1-6]\\./.test(h.textContent));if(headings.length){const index=document.createElement('nav');index.className='tool-index';index.setAttribute('aria-label','Sezioni del simulatore');const label=document.createElement('strong');label.textContent='Vai direttamente a';const links=document.createElement('div');links.className='tool-index-links';headings.forEach((h,i)=>{const id='bivio-section-'+(i+1);h.id=id;const a=document.createElement('a');a.href='#'+id;a.textContent=h.textContent.replace(/^\s*[1-6]\\.\s*/,'').trim();links.append(a)});index.append(label,links);const notice=main.querySelector('.notice');if(notice)notice.insertAdjacentElement('afterend',index);else main.querySelector('h1')?.insertAdjacentElement('afterend',index)}}
 const affiliateCfg=window.DUECONTI_AFFILIATES;document.querySelectorAll('[data-affiliate-slot]').forEach(slot=>{const partner=affiliateCfg?.placements?.[slot.dataset.affiliateSlot];if(!partner||partner.active!==true||typeof partner.url!=='string'||!/^https:\/\//i.test(partner.url)||!partner.name?.trim()||!partner.description?.trim()){slot.remove();return;}const box=document.createElement('aside');box.className='article affiliate-box';const title=document.createElement('h2');title.textContent=partner.name;const desc=document.createElement('p');desc.textContent=partner.description;const note=document.createElement('p');note.className='hint';note.textContent=affiliateCfg.disclosure||'Link promozionale / affiliazione: verifica sempre condizioni e fogli informativi ufficiali.';const link=document.createElement('a');link.href=partner.url;link.target='_blank';link.rel=affiliateCfg.regole?.rel||'sponsored nofollow noopener';link.className='btn secondary';link.textContent=partner.cta||'Scopri il servizio';box.append(title,desc,note,link);slot.replaceWith(box);});
 // Nessun banner informativo automatico sull'anno fiscale: il riferimento resta nei contenuti e nella metodologia.
 if(!cfg||!calc)return;
 document.querySelectorAll('#taxrate').forEach(select=>{select.innerHTML=cfg.forfettario.aliquoteImposta.map(x=>'<option value="'+(x.valore*100)+'">'+x.etichetta+'</option>').join('');select.value=String(cfg.forfettario.aliquotaOrdinaria*100)});
 const regionSelect=$('#region');if(regionSelect&&window.DUECONTI_REGIONS_2026){regionSelect.innerHTML='<option value="">Seleziona la regione</option>'+window.DUECONTI_REGIONS_2026.regioni.map(x=>'<option value="'+x.nome+'">'+x.nome+(x.aliquotePerScaglione?' · MEF 2026':' · aliquota manuale')+'</option>').join('')}
 restore();
 document.querySelectorAll('input[type="number"]').forEach(el=>{el.setAttribute('inputmode',el.step&&Number(el.step)%1!==0?'decimal':'numeric');el.setAttribute('enterkeyhint','done');});
 if(regionSelect&&!regionSelect.value)regionSelect.value='Lazio';
 const fuel=$('#auto-fuel'),price=$('#auto-price'),priceReference=$('#auto-price-reference'),priceReset=$('#auto-price-reset');if(fuel&&price&&window.DUECONTI_MOBILITY_2026){const m=window.DUECONTI_MOBILITY_2026;const reference=()=>fuel.value==='electric'?{value:null,unit:m.elettricita.unita,date:m.elettricita.periodo,source:'ARERA: riferimento domestico vulnerabile, non prezzo ricarica auto'}:({...m.carburanti[fuel.value]});const paintReference=()=>{const r=reference();if(priceReference)priceReference.textContent='Fonte da consultare: '+r.source+' ('+r.date+'). Nessun prezzo medio viene inserito automaticamente: scrivi quanto paghi davvero. '+(fuel.value==='electric'?'Il valore ARERA per la casa non è una tariffa per ricaricare l’auto.':'Apri MIMIT per verificare il distributore e il prezzo aggiornato.');};paintReference();fuel.addEventListener('change',()=>{price.value='';price.dispatchEvent(new Event('input',{bubbles:true}));paintReference()});priceReset?.addEventListener('click',()=>{price.value='';price.dispatchEvent(new Event('input',{bubbles:true}));paintReference()});}
 const forms=[['employee-form',renderEmployee],['piva-form',renderPiva],['compare-form',renderCompare],['auto-form',renderAuto],['projection-form',renderProjection]];
 forms.forEach(([id,fn])=>{const form=$('#'+id);if(!form)return;form.addEventListener('submit',e=>{e.preventDefault();fn()});let frame=0;const schedule=()=>{if(frame)return;frame=requestAnimationFrame(()=>{frame=0;fn()})};form.querySelectorAll('input,select').forEach(el=>{el.addEventListener('input',()=>{if(el.type==='range'){const field=$('#'+el.id.replace(/-range$/,''));if(field)field.value=el.value}if(el.type!=='submit')schedule()});el.addEventListener('change',fn)});fn()});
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
    const backbar=document.createElement('div');backbar.className='dueconti-backbar';backbar.append(button);\n    document.body.insertBefore(backbar,document.body.firstChild);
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