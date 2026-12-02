import {checklistScenari} from "../data/checklist-scenari.js";
import {readStoredJSON,writeStoredJSON,copyText} from "../assets/js/storage.js";
const $=id=>document.getElementById(id),select=$("scenario"),list=$("checklist"),progress=$("progress"),hide=$("hide-done"),feedback=$("feedback"),key="anti-fuffa-checklist-v1";let saved=readStoredJSON(key,{});
select.innerHTML=checklistScenari.map(s=>'<option value="'+s.id+'">'+s.nome+'</option>').join("");
function current(){return checklistScenari.find(s=>s.id===select.value)||checklistScenari[0];}
function render(){const s=current(),done=saved[s.id]||[],completed=s.voci.filter((_,i)=>done.includes(i)).length;progress.textContent=completed+"/"+s.voci.length+" completati";list.innerHTML=s.voci.map((v,i)=>({v,i})).filter(x=>!hide.checked||!done.includes(x.i)).map(({v,i})=>'<article class="card"><label><input type="checkbox" data-index="'+i+'" '+(done.includes(i)?"checked":"")+'> <strong>'+v.titolo+'</strong></label><p><strong>Perché è importante:</strong> '+v.perche+'</p><p class="muted"><strong>Errore tipico:</strong> '+v.errore+'</p></article>').join("");}
select.addEventListener("change",render);hide.addEventListener("change",render);
list.addEventListener("change",e=>{const box=e.target.closest('input[type="checkbox"][data-index]');if(!box)return;const s=current(),arr=new Set(saved[s.id]||[]),i=Number(box.dataset.index);box.checked?arr.add(i):arr.delete(i);saved[s.id]=[...arr];writeStoredJSON(key,saved);render();});
$("reset-list").addEventListener("click",()=>{saved[current().id]=[];writeStoredJSON(key,saved);feedback.textContent="Spunte ripristinate per questo scenario.";render();});
$("copy-list").addEventListener("click",async()=>{const s=current(),done=saved[s.id]||[],txt=s.nome+"\n"+s.voci.map((v,i)=>(done.includes(i)?"[x] ":"[ ] ")+v.titolo).join("\n");feedback.textContent=await copyText(txt)?"Checklist copiata.":"Copia non disponibile in questo browser.";});
$("print-list").addEventListener("click",()=>window.print());render();
