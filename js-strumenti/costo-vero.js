import {parseItalianNumber,formatEuro,formatNumber} from "../assets/js/formatters.js";
const $=id=>document.getElementById(id),form=$("cost-form"),out=$("cost-result");
form.addEventListener("submit",e=>{e.preventDefault();const base=parseItalianNumber($("base").value),up=parseItalianNumber($("upfront").value),rate=parseItalianNumber($("installment").value),extra=parseItalianNumber($("extras").value),n=Number($("count").value),months=Number($("months").value);
if([base,up,rate,extra].some(v=>v===null||v<0)||!Number.isInteger(n)||n<0||!Number.isInteger(months)||months<1){out.textContent="Controlla i campi: importi non negativi, rate intere e periodo di almeno un mese.";return;}
const installments=rate*n,total=up+installments+extra,diff=total-base,monthly=total/months;
out.textContent="Costo totale dei pagamenti inseriti: "+formatEuro(total)+". Anticipo: "+formatEuro(up)+". Rate: "+formatEuro(installments)+". Spese extra: "+formatEuro(extra)+". Differenza rispetto al prezzo base: "+formatEuro(diff)+" ("+(base>0?formatNumber(diff/base*100,1)+"%":"non calcolabile se il prezzo base è zero")+"). Media mensile su "+months+" mesi: "+formatEuro(monthly)+". Confronta il totale con il prezzo base: il prezzo base non viene sommato due volte.";
});
