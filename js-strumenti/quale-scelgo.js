import {criteriComparatore} from "../data/scenari-comparatore.js";
const $=id=>document.getElementById(id),fields=$("criteria-fields"),out=$("choice-result"),form=$("compare-choice");
const keys=["a","b","c"];
function buildFields(){
 fields.replaceChildren();
 criteriComparatore.forEach((criterion,index)=>{
  const box=document.createElement("fieldset");box.className="stack";
  const legend=document.createElement("legend");legend.textContent=(index+1)+". "+criterion.label;box.append(legend);
  const weight=document.createElement("div");weight.className="field";
  const wl=document.createElement("label");wl.htmlFor="weight-"+criterion.id;wl.textContent="Quanto conta per te? (peso 1–5)";
  const ws=document.createElement("select");ws.id="weight-"+criterion.id;
  for(let n=1;n<=5;n++){const o=document.createElement("option");o.value=String(n);o.textContent=n+(n===1?" · Poco":n===5?" · Fondamentale":"");if(n===3)o.selected=true;ws.append(o)}
  weight.append(wl,ws);box.append(weight);
  const ratings=document.createElement("div");ratings.className="grid grid--2";
  keys.forEach(key=>{
   const wrap=document.createElement("div");wrap.className="field";wrap.dataset.rating=key;
   const label=document.createElement("label");label.htmlFor="rating-"+criterion.id+"-"+key;label.textContent="Voto "+key.toUpperCase()+" (1–5)";
   const select=document.createElement("select");select.id="rating-"+criterion.id+"-"+key;
   for(let n=1;n<=5;n++){const o=document.createElement("option");o.value=String(n);o.textContent=n+(n===1?" · Scarso":n===5?" · Ottimo":"");if(n===3)o.selected=true;select.append(o)}
   wrap.append(label,select);ratings.append(wrap);
  });
  box.append(ratings);fields.append(box);
 });
}
function node(tag,text,className){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el}
function calculate(event){
 event.preventDefault();
 const names=keys.map(k=>$("option-"+k).value.trim()),active=names.slice(0,names[2]?3:2);
 if(active.length<2||active.some(n=>!n)){out.textContent="Inserisci almeno due nomi validi.";return}
 const results=active.map((name,index)=>({name,index,score:0,details:[]}));
 let max=0;
 for(const c of criteriComparatore){
  const weight=Number($("weight-"+c.id).value);if(!Number.isInteger(weight)||weight<1||weight>5){out.textContent="Controlla i pesi: devono essere da 1 a 5.";return}
  max+=weight*5;
  const ratings=active.map((_,i)=>Number($("rating-"+c.id+"-"+keys[i]).value));
  if(ratings.some(v=>!Number.isInteger(v)||v<1||v>5)){out.textContent="Controlla i voti: devono essere da 1 a 5.";return}
  results.forEach((r,i)=>{r.score+=ratings[i]*weight;r.details.push({criterion:c.label,weight,rating:ratings[i],points:ratings[i]*weight})});
 }
 const sorted=[...results].sort((a,b)=>b.score-a.score),top=sorted[0],runner=sorted[1],tie=top.score===runner.score;
 out.replaceChildren();
 const badge=node("span",tie?"Pareggio": "Punteggio più alto","status "+(tie?"status--warn":"status--ok"));out.append(badge);
 out.append(node("h2",tie?"Le prime due alternative sono a pari punteggio": "L'alternativa più coerente con i tuoi voti è: "+top.name));
 const intro=node("p",tie?"Le valutazioni inserite non distinguono le prime due opzioni. Rivedi i criteri più importanti per te.":"Ha ottenuto "+top.score+" punti su "+max+" ("+Math.round(top.score/max*100)+"%). Il risultato dipende esclusivamente dai pesi e dai voti che hai scelto.");out.append(intro);
 const grid=node("div",undefined,"result-grid");
 sorted.forEach(r=>{const metric=node("div",undefined,"result-metric");metric.append(node("span",r.name),node("strong",r.score+" / "+max),node("span",Math.round(r.score/max*100)+"% del punteggio massimo"));grid.append(metric)});out.append(grid);
 out.append(node("h3","Perché il risultato è questo"));
 const reasons=node("ul");
 const comparisons=criteriComparatore.map(c=>{const vals=results.map(r=>({name:r.name,...r.details.find(d=>d.criterion===c.label)}));return {criterion:c.label,weight:vals[0].weight,vals,spread:Math.max(...vals.map(v=>v.rating))-Math.min(...vals.map(v=>v.rating))}}).sort((a,b)=>b.spread*b.weight-a.spread*a.weight);
 comparisons.slice(0,3).forEach(c=>{const best=[...c.vals].sort((a,b)=>b.rating-a.rating)[0],worst=[...c.vals].sort((a,b)=>a.rating-b.rating)[0];let msg=c.criterion+": ";msg+=c.spread===0?"tutte le alternative hanno lo stesso voto ("+best.rating+"/5).":best.name+" prevale ("+best.rating+"/5), mentre "+worst.name+" ha "+worst.rating+"/5. Peso assegnato: "+c.weight+"/5.";reasons.append(node("li",msg))});out.append(reasons);
 out.append(node("h3","Dettaglio criterio per criterio"));
 const table=document.createElement("div");table.className="stack";
 comparisons.forEach(c=>{const line=node("div",undefined,"notice");line.append(node("strong",c.criterion+" · peso "+c.weight+"/5"));line.append(node("p",c.vals.map(v=>v.name+": "+v.rating+"/5").join("  |  ")));table.append(line)});out.append(table);
 const footer=node("p","Suggerimento: cambia un peso o un voto e ricalcola. Se la scelta cambia facilmente, significa che le alternative sono vicine o che le tue priorità non sono ancora definite.");footer.className="muted";out.append(footer);
}
buildFields();form.addEventListener("submit",calculate);
form.addEventListener("reset",()=>setTimeout(()=>{buildFields();out.textContent="Compila le valutazioni e calcola il confronto per vedere punteggi, motivazioni e differenze."},0));
