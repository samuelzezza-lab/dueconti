(function(){'use strict';
const $=id=>document.getElementById(id),calc=window.DUECONTI_CALC;
if(!calc)return;
const money=v=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(Number.isFinite(v)?v:0);
const num=id=>{const el=$(id);if(!el||el.value==='')return 0;const v=Number(el.value);return Number.isFinite(v)?v:0;};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function option(prefix){return{type:$(prefix+'-type').value,price:num(prefix+'-price'),entryFee:num(prefix+'-fee'),uses:num(prefix+'-uses'),frequencyUnit:$(prefix+'-frequency').value};}
function chartMarkup(result){
 const W=900,H=330,L=82,R=28,T=26,B=58,plotW=W-L-R,plotH=H-T-B;
 const maxValue=Math.max(1,...result.cumulativeSeries.flatMap(p=>[p.a,p.b]));
 const x=t=>L+(result.months>0?t/result.months:0)*plotW;
 const y=v=>T+plotH-(v/maxValue)*plotH;
 const pointsA=result.cumulativeSeries.map(p=>x(p.months).toFixed(1)+','+y(p.a).toFixed(1)).join(' ');
 const pointsB=result.cumulativeSeries.map(p=>x(p.months).toFixed(1)+','+y(p.b).toFixed(1)).join(' ');
 const unit=$('ub-horizon-unit').value,unitLabel=unit==='days'?'giorni':unit==='years'?'anni':'mesi';
 const duration=num('ub-horizon');
 const ticks=[0,1,2,3,4].map(i=>{const v=maxValue*i/4,yy=y(v);return '<line x1="'+L+'" y1="'+yy+'" x2="'+(W-R)+'" y2="'+yy+'" class="bivio-gridline"/><text x="'+(L-12)+'" y="'+(yy+4)+'" text-anchor="end" class="bivio-axis-label">'+esc(money(v))+'</text>';}).join('');
 const xLabels=[0,.5,1].map(f=>{const xx=L+plotW*f;return '<line x1="'+xx+'" y1="'+(H-B)+'" x2="'+xx+'" y2="'+(H-B+5)+'" class="bivio-axis-line"/><text x="'+xx+'" y="'+(H-25)+'" text-anchor="middle" class="bivio-axis-label">'+(duration*f).toLocaleString('it-IT',{maximumFractionDigits:1})+'</text>';}).join('');
 let crossing='';
 if(result.crossoverMonths!==null){const xx=x(result.crossoverMonths),v=result.cumulativeSeries[0].a+(result.cumulativeSeries[24].a-result.cumulativeSeries[0].a)*(result.crossoverMonths/result.months);crossing='<line x1="'+xx+'" y1="'+T+'" x2="'+xx+'" y2="'+(H-B)+'" class="bivio-crossline"/><circle cx="'+xx+'" cy="'+y(v)+'" r="6" class="bivio-crossdot"/><text x="'+Math.min(W-R-8,Math.max(L+8,xx))+'" y="'+(T+15)+'" text-anchor="'+(xx>W*.72?'end':'start')+'" class="bivio-cross-label">Pareggio</text>';}
 const aName=esc($('ub-a-name').value||'Opzione A'),bName=esc($('ub-b-name').value||'Opzione B');
 return '<div class="bivio-chart-head"><div><h3>Come cambiano i costi nel tempo</h3><p>Le linee mostrano la spesa cumulata: partono dagli eventuali costi iniziali e crescono con le spese ricorrenti.</p></div><span class="tag">Aggiornamento in tempo reale</span></div><div class="bivio-chart-scroll"><svg class="bivio-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Grafico dei costi cumulativi di '+aName+' e '+bName+' nel periodo di '+duration+' '+unitLabel+'">'+ticks+'<line x1="'+L+'" y1="'+T+'" x2="'+L+'" y2="'+(H-B)+'" class="bivio-axis-line"/><line x1="'+L+'" y1="'+(H-B)+'" x2="'+(W-R)+'" y2="'+(H-B)+'" class="bivio-axis-line"/>'+xLabels+crossing+'<polyline points="'+pointsA+'" class="bivio-line-a"/><polyline points="'+pointsB+'" class="bivio-line-b"/><text x="'+(W/2)+'" y="'+(H-5)+'" text-anchor="middle" class="bivio-axis-label">Tempo ('+unitLabel+')</text></svg></div><div class="bivio-chart-legend"><span><i class="legend-a"></i>'+aName+'</span><span><i class="legend-b"></i>'+bName+'</span></div><p class="bivio-chart-note">'+(result.crossoverMonths!==null?'Le linee si incrociano dopo circa '+(unit==='days'?result.crossoverMonths*30.4375:unit==='years'?result.crossoverMonths/12:result.crossoverMonths).toLocaleString('it-IT',{maximumFractionDigits:1})+' '+unitLabel+'. Da quel momento cambia quale opzione ha accumulato meno spesa.':'Con i prezzi e i costi iniziali inseriti non c’è un incrocio nel periodo selezionato. Confronta anche i totali finali qui sotto.')+'</p>';
}
function calcUniversal(){
 const result=calc.bivioUniversale({a:option('ub-a'),b:option('ub-b'),horizonValue:num('ub-horizon'),horizonUnit:$('ub-horizon-unit').value});
 if(!result.valid){$('ub-chart').innerHTML='';$('ub-result').innerHTML='<p>Inserisci prezzi e una durata validi (superiori a zero).</p>';return null;}
 const nameA=$('ub-a-name').value||'Opzione A',nameB=$('ub-b-name').value||'Opzione B';
 const winner=result.saves==='pari'?'Le due opzioni costano uguale':(result.saves==='A'?nameA:nameB);
 const other=result.saves==='A'?nameB:nameA,period=num('ub-horizon')+' '+$('ub-horizon-unit').selectedOptions[0].text.toLowerCase();
 const verdict=result.saves==='pari'?'Nel periodo scelto le due possibilità hanno lo stesso costo.':'Con questi numeri, '+esc(winner)+' ti fa risparmiare '+money(result.difference)+' rispetto a '+esc(other)+'.';
 const chart=chartMarkup(result);
 $('ub-chart').innerHTML=chart;
 const html='<div class="bivio-chart-panel">'+chart+'</div><div class="compare-verdict"><strong>'+verdict+'</strong><p>Il confronto somma i costi iniziali e quelli che si ripetono per '+esc(period)+'. Se cambi prezzi, frequenza o durata, il risultato si aggiorna.</p></div><div class="compare-summary"><div class="stat"><small>Opzione A · '+esc(nameA)+'</small><strong>'+money(result.a.total)+'</strong></div><div class="stat"><small>Opzione B · '+esc(nameB)+'</small><strong>'+money(result.b.total)+'</strong></div><div class="stat '+(result.saves==='pari'?'': 'is-positive')+'"><small>Differenza nel periodo</small><strong>'+money(result.difference)+'</strong></div></div><p>Confronto calcolato su '+esc(period)+'. I valori dipendono dai prezzi che inserisci: non sono tariffe ufficiali né un consiglio d'acquisto.</p>';
 $('ub-result').innerHTML=html;return result;
}
const presets={
gym:{an:'Abbonamento palestra',at:'monthly',ap:39,au:0,af:'month',bn:'Ingressi singoli',bt:'per_use',bp:8,bu:12,bf:'month',h:12,hu:'months'},
gymhome:{an:'Palestra',at:'monthly',ap:39,au:0,af:'month',bn:'Allenamento a casa',bt:'one_time',bp:120,bu:0,bf:'month',h:12,hu:'months'},
lunch:{an:'Pranzo fuori',at:'per_use',ap:12,au:20,af:'month',bn:'Schiscetta',bt:'per_use',bp:4,bu:20,bf:'month',h:1,hu:'months'},
subs:{an:'Abbonamenti attivi',at:'monthly',ap:35,au:0,af:'month',bn:'Disdetta',bt:'one_time',bp:0,bu:0,bf:'month',h:12,hu:'months'}
};
function applyPreset(key){const p=presets[key];if(!p)return;for(const [id,val] of Object.entries({'ub-a-name':p.an,'ub-a-type':p.at,'ub-a-price':p.ap,'ub-a-fee':0,'ub-a-uses':p.au,'ub-a-frequency':p.af,'ub-b-name':p.bn,'ub-b-type':p.bt,'ub-b-price':p.bp,'ub-b-fee':0,'ub-b-uses':p.bu,'ub-b-frequency':p.bf,'ub-horizon':p.h,'ub-horizon-unit':p.hu}))$(id).value=val;calcUniversal();}
function familyInputs(){return{years:num('fb-years'),income1:num('fb-income1'),income2:num('fb-income2'),otherIncome:num('fb-other-income'),rent:num('fb-rent'),rentCondo:num('fb-rent-condo'),rentGrowth:num('fb-rent-growth'),price:num('fb-price'),downPayment:num('fb-down'),loanYears:num('fb-loan-years'),tan:num('fb-tan'),purchaseCosts:num('fb-notary')+num('fb-taxes')+num('fb-agency')+num('fb-bank-costs'),maintenanceAnnual:num('fb-maintenance'),ownerCondo:num('fb-owner-condo'),imuInsuranceAnnual:num('fb-imu-insurance'),appreciation:num('fb-appreciation'),opportunityReturn:num('fb-opportunity')};}
function pct(v){return v===null?'—':(v*100).toFixed(1).replace('.',',')+'%';}
function calcFamily(){const x=calc.affittoAcquisto(familyInputs());if(!x.valid){$('fb-result').innerHTML='<p>Controlla prezzo immobile, canone e orizzonte temporale.</p>';return;}
const diff=x.ownerNetCost-x.rentNetCost,verdict=x.moreConvenient==='equal'?'Affitto e acquisto risultano equivalenti':x.moreConvenient==='rent'?'L’affitto risulta meno costoso':'L’acquisto risulta meno costoso';
const ratio=x.difference,monthlyDiff=ratio/(x.years*12);
let html='<h3>Confronto patrimoniale per la famiglia</h3><div class="result-grid"><div><span>Costo netto affitto</span><strong>'+money(x.rentNetCost)+'</strong></div><div><span>Costo netto acquisto</span><strong>'+money(x.ownerNetCost)+'</strong></div><div><span>Differenza sull’intero periodo</span><strong>'+money(ratio)+'</strong></div><div><span>Differenza media mensile</span><strong>'+money(monthlyDiff)+'</strong></div><div><span>Rata mutuo mensile</span><strong>'+money(x.monthlyMortgage)+'</strong></div><div><span>Debito residuo alla fine</span><strong>'+money(x.residualDebt)+'</strong></div><div><span>Valore stimato casa alla fine</span><strong>'+money(x.houseValue)+'</strong></div><div><span>Capitale finale nello scenario affitto</span><strong>'+money(x.investedCapital)+'</strong></div><div><span>Rendimento ipotetico maturato sul capitale</span><strong>'+money(x.investmentGain)+'</strong></div></div><p><strong>'+verdict+'</strong> di circa '+money(ratio)+' sul periodo di '+x.years+' anni, secondo le ipotesi inserite. '+(x.moreConvenient==='equal'?'I costi netti risultano sostanzialmente uguali.':x.breakEven?'Il punto di pareggio stimato si verifica dopo circa '+x.breakEven.years.toFixed(1).replace('.',',')+' anni.':'Non emerge un punto di pareggio entro l’orizzonte selezionato.')+'</p><h3>Sostenibilità sul reddito familiare</h3><p>Reddito netto familiare: <strong>'+money(x.income)+'/mese</strong>. Canone più spese indicate: <strong>'+pct(x.rentBurden)+'</strong> del reddito. Rata più costi ricorrenti di proprietà: <strong>'+pct(x.ownerBurden)+'</strong> del reddito. Sono indicatori di incidenza, non soglie universali di concessione del mutuo o garanzia di sostenibilità.</p><h3>Perché cambia il risultato</h3><p>L’anticipo e i costi iniziali pesano subito sull’acquisto; il capitale non impiegato nell’affitto viene invece valorizzato al rendimento ipotizzato. Il mutuo combina quota capitale e interessi: alla fine dell’orizzonte, il debito residuo viene sottratto dal valore stimato della casa. L’aumento del canone, la rivalutazione immobiliare, la manutenzione e il tasso possono spostare il pareggio di diversi anni.</p><p><strong>Avvertenze:</strong> il TAN resta costante per tutta la simulazione; il costo di acquisto iniziale è un input e non una tariffa ufficiale; la rivalutazione dell’immobile e il rendimento della liquidità sono scenari ipotetici. Verifica imposte prima/seconda casa, notaio, agenzia, istruttoria, perizia, IMU, assicurazione, lavori e costi di vendita. '+esc(x.note)+'</p><p><strong>Confronto anno per anno</strong></p><div class="table-wrap"><table><thead><tr><th>Anno</th><th>Affitto netto</th><th>Acquisto netto</th><th>Debito residuo</th><th>Valore casa</th></tr></thead><tbody>'+x.rows.map(r=>'<tr><td>'+r.year.toFixed(0)+'</td><td>'+money(r.rentNet)+'</td><td>'+money(r.ownerNet)+'</td><td>'+money(r.residualDebt)+'</td><td>'+money(r.houseValue)+'</td></tr>').join('')+'</tbody></table></div>';
$('fb-result').innerHTML=html;
}
function bind(prefix,fn){document.querySelectorAll('input[id^="'+prefix+'"],select[id^="'+prefix+'"]').forEach(el=>{el.addEventListener('input',fn);el.addEventListener('change',fn);});}
document.querySelectorAll('[data-choice-preset]').forEach(b=>b.addEventListener('click',()=>applyPreset(b.dataset.choicePreset)));
const familyPresets={
 couple:{'fb-income1':2600,'fb-income2':1800,'fb-other-income':0,'fb-rent':900,'fb-rent-condo':100,'fb-rent-growth':2,'fb-price':250000,'fb-down':50000,'fb-loan-years':25,'fb-tan':3.5,'fb-notary':2500,'fb-taxes':3500,'fb-agency':5000,'fb-bank-costs':1000,'fb-maintenance':1500,'fb-owner-condo':100,'fb-imu-insurance':600,'fb-appreciation':1,'fb-opportunity':2.5,'fb-years':10},
 family:{'fb-income1':3000,'fb-income2':2200,'fb-other-income':300,'fb-rent':1200,'fb-rent-condo':150,'fb-rent-growth':2,'fb-price':320000,'fb-down':80000,'fb-loan-years':25,'fb-tan':3.5,'fb-notary':3000,'fb-taxes':4500,'fb-agency':6500,'fb-bank-costs':1200,'fb-maintenance':1800,'fb-owner-condo':140,'fb-imu-insurance':700,'fb-appreciation':1,'fb-opportunity':2.5,'fb-years':15}
};
document.querySelectorAll('[data-family-preset]').forEach(button=>button.addEventListener('click',()=>{
 const preset=familyPresets[button.dataset.familyPreset];if(!preset)return;
 Object.entries(preset).forEach(([id,value])=>{const field=$(id);if(!field)return;field.value=String(value);field.dispatchEvent(new Event('input',{bubbles:true}));});
 calcFamily();button.textContent='Scenario caricato ✓';
}));

$('ub-calculate').addEventListener('click',calcUniversal);
$('fb-calculate').addEventListener('click',calcFamily);
bind('ub-',calcUniversal);
bind('fb-',calcFamily);
calcUniversal();
calcFamily();
})();