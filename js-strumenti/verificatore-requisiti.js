const $=id=>document.getElementById(id);
const list=$("requirements"),out=$("verification-result");
let nextId=0;
function addRequirement(label="",status="unknown"){
 const id=++nextId,card=document.createElement("fieldset");card.className="grid";card.dataset.requirement=String(id);
 const legend=document.createElement("legend");legend.textContent="Requisito "+id;card.append(legend);
 const field=document.createElement("div");field.className="field";
 const title=document.createElement("label");title.htmlFor="req-title-"+id;title.textContent="Condizione indicata nell'avviso";
 const input=document.createElement("input");input.id="req-title-"+id;input.maxLength=220;input.placeholder="Es. Residenza nel territorio indicato";input.value=label;input.required=true;
 field.append(title,input);
 const state=document.createElement("div");state.className="field";
 const stateLabel=document.createElement("label");stateLabel.htmlFor="req-state-"+id;stateLabel.textContent="La condizione è soddisfatta?";
 const select=document.createElement("select");select.id="req-state-"+id;
 [["unknown","Non lo so / da verificare"],["yes","Sì, risulta soddisfatta"],["no","No, non risulta soddisfatta"]].forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;select.append(o)});
 select.value=status;state.append(stateLabel,select);
 const remove=document.createElement("button");remove.type="button";remove.className="button button--secondary";remove.textContent="Rimuovi requisito";remove.addEventListener("click",()=>{card.remove();renumber()});
 card.append(field,state,remove);list.append(card);renumber();
}
function renumber(){[...list.querySelectorAll("fieldset")].forEach((el,i)=>{el.querySelector("legend").textContent="Requisito "+(i+1)})}
function evaluate(){
 const rows=[...list.querySelectorAll("fieldset")];
 if(!rows.length){out.textContent="Aggiungi almeno un requisito.";return}
 const items=rows.map((row)=>({title:row.querySelector("input").value.trim(),status:row.querySelector("select").value}));
 if(items.some(x=>!x.title)){out.textContent="Descrivi ogni requisito prima di valutare.";return}
 const no=items.filter(x=>x.status==="no"),unknown=items.filter(x=>x.status==="unknown"),yes=items.filter(x=>x.status==="yes");
 const name=$("measure-name").value.trim()||"Misura non specificata";
 const source=$("source-name").value.trim(),date=$("checked-date").value;
 let heading,detail,cls;
 if(no.length){heading="Attenzione: almeno una condizione non risulta soddisfatta";detail="Sulla base delle risposte inserite, "+no.length+" requisito/i risultano non soddisfatti. Verifica se l'avviso prevede eccezioni, alternative o casi particolari.";cls="status--warn"}
 else if(unknown.length){heading="Dati insufficienti: servono altre verifiche";detail=yes.length+" requisito/i segnati come soddisfatti; "+unknown.length+" ancora da verificare. Non è possibile concludere il controllo.";cls="status--warn"}
 else{heading="Allineato ai requisiti che hai inserito";detail="Tutti i "+yes.length+" requisiti riportati risultano soddisfatti secondo le tue risposte. Questo non conferma l'idoneità complessiva: potrebbero esserci altre condizioni, esclusioni o documenti da controllare.";cls="status--ok"}
 out.replaceChildren();
 const badge=document.createElement("span");badge.className="status "+cls;badge.textContent=heading;
 const h=document.createElement("h2");h.textContent=name;
 const p=document.createElement("p");p.textContent=detail;
 const meta=document.createElement("p");meta.className="muted";meta.textContent="Fonte: "+(source||"non indicata")+" · Verificata il: "+(date||"data non indicata");
 const summary=document.createElement("ul");
 items.forEach(item=>{const li=document.createElement("li");li.textContent=(item.status==="yes"?"✓ ":item.status==="no"?"! ":"? ")+item.title;summary.append(li)});
 const caution=document.createElement("p");caution.className="muted";caution.textContent="Esito automatico basato esclusivamente sulle condizioni e sulle risposte inserite. Non costituisce una valutazione ufficiale.";
 out.append(badge,h,p,meta,summary,caution);
}
$("add-requirement").addEventListener("click",()=>addRequirement());
$("evaluate").addEventListener("click",evaluate);
addRequirement();
