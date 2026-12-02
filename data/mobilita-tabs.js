(()=>{'use strict';
const $=id=>document.getElementById(id);
const money=v=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(Number(v)||0);
const value=id=>{const el=$(id);if(!el||el.value==='')return 0;const v=Number(el.value);return Number.isFinite(v)?v:0;};
function showUniversityPanel(id){document.querySelectorAll('#mobility-panel-universita .university-subpanel').forEach(x=>x.hidden=x.id!==id);}
function showTab(name){
 document.querySelectorAll('[data-mobility-tab]').forEach(b=>{const active=b.dataset.mobilityTab===name;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));});
 document.querySelectorAll('.mobility-panel').forEach(p=>p.hidden=p.id!=='mobility-panel-'+name);
 if(name==='universita')showUniversityPanel('universita-scelta');
}
function familyInputs(){return{years:value('fb-years'),income1:value('fb-income1'),income2:value('fb-income2'),otherIncome:value('fb-other-income'),rent:value('fb-rent'),rentCondo:value('fb-rent-condo'),rentGrowth:value('fb-rent-growth'),price:value('fb-price'),downPayment:value('fb-down'),loanYears:value('fb-loan-years'),tan:value('fb-tan'),purchaseCosts:value('fb-notary')+value('fb-taxes')+value('fb-agency')+value('fb-bank-costs'),maintenanceAnnual:value('fb-maintenance'),ownerCondo:value('fb-owner-condo'),imuInsuranceAnnual:value('fb-imu-insurance'),appreciation:value('fb-appreciation'),opportunityReturn:value('fb-opportunity')};}
function familyCalculate(){
 const x=window.DUECONTI_CALC.affittoAcquisto(familyInputs());
 if(!x.valid){$('fb-result').innerHTML='<p>Controlla il prezzo della casa, l’affitto e gli anni scelti.</p>';return;}
 const verdict=x.moreConvenient==='equal'?'Affitto e acquisto hanno un costo simile':x.moreConvenient==='rent'?'Con questi numeri, l’affitto costa meno':'Con questi numeri, comprare casa costa meno';
 const delta=x.moreConvenient==='equal'?'': ' La differenza stimata è di '+money(x.difference)+' nell’intero periodo.';
 const rows=x.rows.map(r=>'<tr><td>'+r.year.toFixed(0)+'</td><td>'+money(r.rentNet)+'</td><td>'+money(r.ownerNet)+'</td><td>'+money(r.residualDebt)+'</td></tr>').join('');
 const winner=x.moreConvenient==='equal'?'Affitto e acquisto hanno un costo simile':x.moreConvenient==='rent'?'Con questi numeri, l’affitto costa meno':'Con questi numeri, comprare casa costa meno';
 const max=Math.max(1,x.rentNetCost,x.ownerNetCost);
 $('fb-result').innerHTML='<div class="result"><div class="compare-verdict"><strong>'+winner+'.</strong><p>'+(x.moreConvenient==='equal'?'La differenza è trascurabile.':'La differenza stimata è di '+money(x.difference)+' nell’intero periodo di '+x.years+' anni.')+' Il risultato dipende da tasso, spese, durata e valore futuro inseriti.</p></div><div class="compare-summary"><div class="stat"><small>Opzione A · affitto</small><strong>'+money(x.rentNetCost)+'</strong></div><div class="stat"><small>Opzione B · acquisto</small><strong>'+money(x.ownerNetCost)+'</strong></div><div class="stat '+(x.moreConvenient==='equal'?'': 'is-positive')+'"><small>Differenza vera nel periodo</small><strong>'+money(x.difference)+'</strong></div></div><div class="compare-bars"><div><strong>Opzione A · affitto</strong><span style="width:'+(x.rentNetCost/max*100)+'%"></span><b>'+money(x.rentNetCost)+'</b></div><div><strong>Opzione B · acquisto</strong><span style="width:'+(x.ownerNetCost/max*100)+'%"></span><b>'+money(x.ownerNetCost)+'</b></div></div><div class="stats"><div class="stat"><small>Rata mutuo al mese</small><b>'+money(x.monthlyMortgage)+'</b></div><div class="stat"><small>Debito da restituire alla fine</small><b>'+money(x.residualDebt)+'</b></div><div class="stat"><small>Valore stimato della casa</small><b>'+money(x.houseValue)+'</b></div><div class="stat"><small>Risparmi nello scenario affitto</small><b>'+money(x.investedCapital)+'</b></div></div><h3>Confronto anno per anno</h3><div class="table-wrap"><table><thead><tr><th>Anno</th><th>Affitto</th><th>Acquisto</th><th>Debito residuo</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="hint">Il confronto considera il valore residuo della casa e i risparmi ipotizzati nello scenario affitto. TAN, aumento dei canoni, rivalutazione e spese sono ipotesi modificabili, non previsioni garantite.</p></div>';
}
const presets={
 couple:{'fb-income1':2600,'fb-income2':1800,'fb-other-income':0,'fb-rent':900,'fb-rent-condo':100,'fb-rent-growth':2,'fb-price':250000,'fb-down':50000,'fb-loan-years':25,'fb-tan':3.5,'fb-notary':2500,'fb-taxes':3500,'fb-agency':5000,'fb-bank-costs':1000,'fb-maintenance':1500,'fb-owner-condo':100,'fb-imu-insurance':600,'fb-appreciation':1,'fb-opportunity':2.5,'fb-years':10},
 family:{'fb-income1':3000,'fb-income2':2200,'fb-other-income':300,'fb-rent':1200,'fb-rent-condo':150,'fb-rent-growth':2,'fb-price':320000,'fb-down':80000,'fb-loan-years':25,'fb-tan':3.5,'fb-notary':3000,'fb-taxes':4500,'fb-agency':6500,'fb-bank-costs':1200,'fb-maintenance':1800,'fb-owner-condo':140,'fb-imu-insurance':700,'fb-appreciation':1,'fb-opportunity':2.5,'fb-years':15}
};
document.addEventListener('DOMContentLoaded',()=>{
 document.querySelectorAll('[data-mobility-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.mobilityTab)));
 document.querySelectorAll('[data-bivio-open]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();showUniversityPanel(b.dataset.bivioOpen);}));
 document.querySelectorAll('#mobility-panel-universita [data-bivio-back]').forEach(b=>b.addEventListener('click',()=>showUniversityPanel('universita-scelta')));
 document.querySelectorAll('[data-mobility-back]').forEach(b=>b.addEventListener('click',()=>showTab('auto')));
 document.querySelectorAll('[data-family-preset]').forEach(b=>b.addEventListener('click',()=>{const p=presets[b.dataset.familyPreset];if(!p)return;Object.entries(p).forEach(([id,v])=>{if($(id))$(id).value=String(v)});familyCalculate();b.textContent='Esempio caricato ✓';}));
 let familyFrame=0;const scheduleFamily=()=>{if(familyFrame)return;familyFrame=requestAnimationFrame(()=>{familyFrame=0;familyCalculate();});};document.querySelectorAll('#mobility-panel-casa input').forEach(el=>{el.addEventListener('input',scheduleFamily);el.addEventListener('change',familyCalculate);});
 $('fb-calculate')?.addEventListener('click',familyCalculate);
 showTab('auto');
});
})();