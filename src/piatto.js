(()=> {
"use strict";
const $=s=>document.querySelector(s);
const presets={
 pasta:{name:"Pasta",unit:"g",price:1.70,priceUnit:"kg"},
 riso:{name:"Riso",unit:"g",price:2.40,priceUnit:"kg"},
 olio:{name:"Olio extravergine",unit:"ml",price:8.40,priceUnit:"l"},
 passata:{name:"Passata di pomodoro",unit:"g",price:1.80,priceUnit:"kg"},
 formaggio:{name:"Formaggio grattugiato",unit:"g",price:13.00,priceUnit:"kg"},
 sale:{name:"Sale",unit:"g",price:0.60,priceUnit:"kg"},
 pepe:{name:"Pepe",unit:"g",price:28.00,priceUnit:"kg"},
 uova:{name:"Uova",unit:"porzioni",price:0.35,priceUnit:"porzione"},
 latte:{name:"Latte",unit:"ml",price:1.60,priceUnit:"l"},
 burro:{name:"Burro",unit:"g",price:10.00,priceUnit:"kg"},
 verdure:{name:"Verdure miste",unit:"g",price:3.00,priceUnit:"kg"},
 altro:{name:"Altro ingrediente",unit:"g",price:2.00,priceUnit:"kg"}
};
const cooking={
 gas:{label:"Gas",power:0.12,powerLabel:"Consumo medio (Smc/ora)",tariff:1.20,tariffLabel:"Costo del gas (€/Smc)",help:"Valore iniziale indicativo per un fornello acceso a fiamma media. Il consumo reale cambia con il bruciatore e la regolazione della fiamma."},
 induction:{label:"Piano a induzione",power:1.8,powerLabel:"Potenza media (kW)",tariff:0.30,tariffLabel:"Costo elettricità (€/kWh)",help:"Valore iniziale indicativo. La potenza effettiva dipende dal livello scelto, dalla pentola e dal piano."},
 oven:{label:"Forno elettrico",power:2.2,powerLabel:"Potenza media (kW)",tariff:0.30,tariffLabel:"Costo elettricità (€/kWh)",help:"Il calcolo considera i minuti indicati. Se il forno richiede preriscaldamento, aggiungi quei minuti al tempo di utilizzo."},
 airfryer:{label:"Friggitrice ad aria",power:1.4,powerLabel:"Potenza media (kW)",tariff:0.30,tariffLabel:"Costo elettricità (€/kWh)",help:"Valore iniziale indicativo. Controlla la potenza riportata sulla targhetta del tuo apparecchio."}
};
let rows=[],nextId=1;
const fmt=n=>new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(Number.isFinite(n)?n:0);
const num=(v,max=100000)=>{const n=Number(String(v).replace(",","."));return Number.isFinite(n)?Math.min(max,Math.max(0,n)):0};
function addRow(key){
 const p=presets[key]||presets.altro;
 rows.push({id:nextId++,name:p.name,unit:p.unit,price:p.price,priceUnit:p.priceUnit,quantity:key==="pasta"?100:key==="passata"?80:key==="olio"?10:key==="formaggio"?15:key==="uova"?1:key==="latte"?100:key==="burro"?10:key==="sale"?2:key==="pepe"?1:key==="verdure"?100:100});
 renderRows();
}
function rowCost(row){
 const quantity=num(row.quantity,100000),price=num(row.price,1000);
 if(row.unit==="porzioni")return quantity*price;
 return quantity*price/(row.unit==="g"?1000:1000);
}
function makeField(label,type,value,attrs,onChange){
 const wrap=document.createElement("label");wrap.className="ingredient-field";const text=document.createElement("span");text.textContent=label;
 const input=document.createElement("input");input.type=type;input.value=String(value);input.required=true;
 Object.entries(attrs||{}).forEach(([k,v])=>input.setAttribute(k,String(v)));
 input.addEventListener("input",()=>onChange(input.value));wrap.append(text,input);return wrap;
}
function renderRows(){
 const root=$("#ingredient-list");root.replaceChildren();
 if(!rows.length){const p=document.createElement("p");p.className="plate-empty";p.textContent="Non hai ancora aggiunto ingredienti. Scegli un ingrediente dal menu qui sotto.";root.append(p)}
 rows.forEach(row=>{
  const card=document.createElement("article");card.className="ingredient-row";
  const top=document.createElement("div");top.className="ingredient-row-top";
  const name=document.createElement("input");name.type="text";name.maxLength=60;name.value=row.name;name.setAttribute("aria-label","Nome ingrediente");name.addEventListener("input",()=>{const clean=name.value.replace(/[\\u0000-\\u001f\\u007f<>]/g,"").slice(0,60);if(name.value!==clean)name.value=clean;row.name=clean;calculate()});
  const remove=document.createElement("button");remove.type="button";remove.className="ingredient-remove";remove.textContent="Rimuovi";remove.setAttribute("aria-label","Rimuovi "+row.name);remove.addEventListener("click",()=>{rows=rows.filter(x=>x.id!==row.id);renderRows()});
  top.append(name,remove);
  const fields=document.createElement("div");fields.className="ingredient-fields";
  fields.append(makeField("Quantità", "number",row.quantity,{min:"0",max:"100000",step:"any",inputmode:"decimal"},v=>{row.quantity=v;calculate()}));
  const unitWrap=document.createElement("label");unitWrap.className="ingredient-field";const unitLabel=document.createElement("span");unitLabel.textContent="Unità";const unit=document.createElement("select");
  [["g","grammi"],["ml","millilitri"],["porzioni","porzioni"]].forEach(([v,l])=>{const o=document.createElement("option");o.value=v;o.textContent=l;unit.append(o)});unit.value=row.unit;unit.addEventListener("change",()=>{row.unit=unit.value;renderRows()});unitWrap.append(unitLabel,unit);fields.append(unitWrap);
  fields.append(makeField(row.unit==="porzioni"?"Prezzo per porzione (€)":row.unit==="ml"?"Prezzo al litro (€)":"Prezzo al kg (€)","number",row.price,{min:"0",max:"1000",step:"0.01",inputmode:"decimal"},v=>{row.price=v;calculate()}));
  const cost=document.createElement("div");cost.className="ingredient-cost";const costLabel=document.createElement("span");costLabel.textContent="Costo ingrediente";const costValue=document.createElement("strong");costValue.textContent=fmt(rowCost(row));cost.append(costLabel,costValue);
  const note=document.createElement("p");note.className="ingredient-row-note";note.textContent=row.unit==="porzioni"?"Inserisci il prezzo per una porzione.":"Inserisci il prezzo per kg o per litro, come riportato sul cartellino.";card.append(top,fields,cost,note);root.append(card);
 });
 calculate();
}
function updateMethod(){
 const method=cooking[$("#cook-method").value]?$("#cook-method").value:"gas",c=cooking[method];
 $("#power-label").querySelector("span")?.remove();
 const powerLabel=$("#power-label");powerLabel.firstChild.textContent=c.powerLabel;
 $("#energy-price-label").firstChild.textContent=c.tariffLabel;
 $("#cook-power").value=String(c.power);$("#energy-price").value=String(c.tariff);
 $("#cook-method-help").textContent=c.help;
 calculate();
}
function calculate(){
 const ingredients=rows.reduce((s,r)=>s+rowCost(r),0);
 const method=$("#cook-method").value,c=cooking[method];
 const minutes=Math.max(0,num($("#cook-minutes").value));
 const power=Math.max(0,num($("#cook-power").value));
 const tariff=Math.max(0,num($("#energy-price").value));
 const servings=Math.max(1,Math.min(50,Math.round(num($("#servings").value,50)||1)));
 const cookingCost=method==="gas"?(power*minutes/60*tariff):(power*minutes/60*tariff);
 const total=ingredients+cookingCost;
 $("#ingredients-total").textContent=fmt(ingredients);
 $("#cooking-total").textContent=fmt(cookingCost);
 $("#dish-total").textContent=fmt(total);
 $("#serving-total").textContent=fmt(total/servings);
 $("#calculation-detail").textContent=method==="gas"
 ? "Gas: "+power.toLocaleString("it-IT")+" Smc/ora × "+minutes+" minuti ÷ 60 × "+fmt(tariff)+"/Smc."
 : "Elettricità: "+power.toLocaleString("it-IT")+" kW × "+minutes+" minuti ÷ 60 × "+fmt(tariff)+"/kWh.";
 $("#ingredient-list").querySelectorAll(".ingredient-row").forEach((el,i)=>{const strong=el.querySelector(".ingredient-cost strong");if(strong&&rows[i])strong.textContent=fmt(rowCost(rows[i]))});
}
$("#add-ingredient").addEventListener("click",()=>{addRow($("#ingredient-preset").value)});
$("#cook-method").addEventListener("change",updateMethod);
["#cook-minutes","#cook-power","#energy-price","#servings"].forEach(sel=>$(sel).addEventListener("input",calculate));
$("#reset-plate").addEventListener("click",()=>{rows=[];addRow("pasta");addRow("passata");addRow("olio");addRow("formaggio");$("#cook-method").value="gas";$("#cook-minutes").value="15";$("#servings").value="2";updateMethod();$("#ingredient-preset").value="pasta"});
addRow("pasta");addRow("passata");addRow("olio");addRow("formaggio");updateMethod();
})();