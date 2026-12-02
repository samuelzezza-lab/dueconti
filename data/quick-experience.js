(()=>{'use strict';
const $=id=>document.getElementById(id);
const fire=el=>{el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));};
const set=(id,fn)=>{const el=$(id);if(!el)return;const old=Number(el.value);if(!Number.isFinite(old))return;const min=el.min===''?-Infinity:Number(el.min),max=el.max===''?Infinity:Number(el.max);el.value=String(Math.min(max,Math.max(min,fn(old))));fire(el);};
const addScenarios=(anchor,items)=>{if(!anchor||!items.length)return;const box=document.createElement('div');box.className='quick-scenarios';box.innerHTML='<strong>E se…</strong><span>Prova una modifica senza perdere i tuoi dati.</span>';items.forEach(item=>{const b=document.createElement('button');b.type='button';b.className='btn secondary';b.textContent=item.label;b.addEventListener('click',()=>{item.run();b.textContent='Applicato ✓';});box.append(b)});anchor.insertAdjacentElement('afterend',box);};
const addDataKey=form=>{if(!form||form.querySelector('.data-key'))return;const key=document.createElement('div');key.className='data-key';key.innerHTML='<span><b>Riferimento 2026</b><small>Aliquote e prezzi ufficiali, quando disponibili.</small></span><span><b>Il tuo valore</b><small>Il dato che inserisci o puoi modificare.</small></span>';const preset=form.querySelector('.preset-row');const heading=form.querySelector('h2');(preset||heading||form.firstElementChild)?.insertAdjacentElement('afterend',key);};
const makeAdvanced=(form,headingIndex)=>{if(!form||form.querySelector('.advanced-fields'))return;const grid=form.querySelector('.form-grid');if(!grid)return;const headings=[...grid.querySelectorAll(':scope > .form-section-heading')];const start=headings[headingIndex];if(!start)return;const d=document.createElement('details');d.className='advanced-fields';d.innerHTML='<summary>Altri dati per un calcolo più preciso</summary><div class="advanced-fields-content"></div>';const content=d.querySelector('.advanced-fields-content');let node=start;while(node){const next=node.nextElementSibling;content.append(node);node=next;}content.querySelectorAll('[required]').forEach(el=>{el.dataset.wasRequired='true';el.removeAttribute('required');});grid.append(d);};
const makeFieldAdvanced=(grid,keep)=>{if(!grid||grid.querySelector('.advanced-fields'))return;const nodes=[...grid.children];if(nodes.length<=keep)return;const d=document.createElement('details');d.className='advanced-fields';d.innerHTML='<summary>Altri dati e spese (facoltativi)</summary><div class="advanced-fields-content"></div>';const content=d.querySelector('.advanced-fields-content');nodes.slice(keep).forEach(n=>content.append(n));content.querySelectorAll('[required]').forEach(el=>{el.dataset.wasRequired='true';el.removeAttribute('required');});grid.append(d);};
document.addEventListener('DOMContentLoaded',()=>{
 const file=location.pathname.split('/').pop();
 const forms=['employee-form','piva-form','compare-form','auto-form','projection-form'];
 forms.forEach(id=>{const f=$(id);if(f)addDataKey(f);});
 makeAdvanced($('employee-form'),1);
 makeAdvanced($('piva-form'),1);
 makeAdvanced($('compare-form'),1);
 makeAdvanced($('projection-form'),1);
 const autoGrid=$('auto-form')?.querySelector('.form-grid');if(autoGrid)makeFieldAdvanced(autoGrid,5);
 const family=$('affitto-acquisto-famiglia');
 if(family){addDataKey(family);const grid=family.querySelector('.form-grid');if(grid)makeFieldAdvanced(grid,2);}
 ['bivio-universale','universita-costi','casa-stanza','budget-mensile'].forEach(id=>addDataKey($(id)));
 const fee=$('universita-costi');
 if(fee){const grid=fee.querySelector('.form-grid');if(grid){const link=grid.querySelector('#bv-fee-url')?.closest('.field');if(link){const d=document.createElement('details');d.className='advanced-fields';d.innerHTML='<summary>Altri dati (facoltativi)</summary><div class="advanced-fields-content"></div>';d.querySelector('.advanced-fields-content').append(link);grid.append(d);}}}
 document.querySelectorAll('.tool-faq details').forEach(d=>d.open=true);
 const ref=document.createElement('p');ref.className='reference-note';ref.textContent='I calcoli usano i dati di riferimento 2026 quando disponibili. I valori che inserisci restano sempre modificabili. I dati 2027 saranno aggiornati appena pubblicati e verificati. Le stime non sono consulenza fiscale, finanziaria o creditizia.';
 document.querySelectorAll('main.page > .tool-intro').forEach(x=>{if(!x.nextElementSibling?.classList.contains('reference-note'))x.insertAdjacentElement('afterend',ref.cloneNode(true));});
 addScenarios($('employee-form')?.querySelector('.preset-row'),[
  {label:'Stipendio +10%',run:()=>set('ral',v=>v*1.1)},
  {label:'Stipendio −10%',run:()=>set('ral',v=>v*.9)},
  {label:'Passa a 14 mensilità',run:()=>{const x=$('months');if(x){x.value='14';fire(x);}}}
 ]);
 addScenarios($('piva-form')?.querySelector('.preset-row'),[
  {label:'Fatturato +20%',run:()=>set('revenue',v=>v*1.2)},
  {label:'Fatturato −20%',run:()=>set('revenue',v=>v*.8)},
  {label:'Spese +500 €',run:()=>set('other',v=>v+500)}
 ]);
 addScenarios($('compare-form')?.querySelector('.preset-row'),[
  {label:'Stipendio +10%',run:()=>set('ral',v=>v*1.1)},
  {label:'Costi P.IVA +20%',run:()=>set('piva-costs',v=>v*1.2)},
  {label:'Costi P.IVA −20%',run:()=>set('piva-costs',v=>v*.8)}
 ]);
 addScenarios($('auto-form')?.querySelector('.preset-row'),[
  {label:'Percorri +20% km',run:()=>set('auto-km',v=>v*1.2)},
  {label:'Carburante +10%',run:()=>set('auto-price',v=>v*1.1)},
  {label:'Calcola su 10 anni',run:()=>set('auto-years',()=>10)}
 ]);
 addScenarios($('projection-form')?.querySelector('.preset-row'),[
  {label:'Risparmia +50 €/mese',run:()=>set('monthly-saving',v=>v+50)},
  {label:'Aggiungi 5 anni',run:()=>set('projection-years',v=>v+5)},
  {label:'Crescita +1 punto',run:()=>set('annual-return',v=>v+1)}
 ]);
 const familyPreset=family?.querySelector('.preset-row');
 addScenarios(familyPreset,[
  {label:'Affitto +10%',run:()=>set('fb-rent',v=>v*1.1)},
  {label:'Tasso mutuo +1 punto',run:()=>set('fb-tan',v=>v+1)},
  {label:'Mutuo +5 anni',run:()=>set('fb-loan-years',v=>v+5)}
 ]);
 addScenarios($('casa-stanza')?.querySelector('h2'),[
  {label:'Affitto +10%',run:()=>set('bv-rent',v=>v*1.1)},
  {label:'Bollette +50 €',run:()=>set('bv-utilities',v=>v+50)},
  {label:'Tasso mutuo +1 punto',run:()=>set('bv-mortgage-rate',v=>v+1)}
 ]);
 addScenarios($('universita-costi')?.querySelector('h3')?.previousElementSibling,[
  {label:'Tasse +10%',run:()=>set('bv-tuition',v=>v*1.1)},
  {label:'Borsa +500 €',run:()=>set('bv-scholarship',v=>v+500)},
  {label:'Un anno in più',run:()=>set('bv-years',v=>v+1)}
 ]);
 addScenarios($('bivio-universale')?.querySelector('.preset-row'),[
  {label:'Prima opzione −10%',run:()=>set('ub-a-price',v=>v*.9)},
  {label:'Seconda opzione +10%',run:()=>set('ub-b-price',v=>v*1.1)},
  {label:'Due utilizzi in più',run:()=>{set('ub-a-uses',v=>v+2);set('ub-b-uses',v=>v+2);}}
 ]);
 addScenarios($('budget-mensile')?.querySelector('h2'),[
  {label:'Spese +100 €',run:()=>set('bv-other',v=>v+100)},
  {label:'Spesa cibo +50 €',run:()=>set('bv-food',v=>v+50)}
 ]);
});
})();