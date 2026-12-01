/* DueConti — motore puro: nessun accesso al DOM o alla rete. */
(function(g){
 'use strict';
 const finite=(v,fallback=0)=>Number.isFinite(Number(v))?Number(v):fallback;
 function irpef(imponibile,config){
  let residuo=Math.max(0,finite(imponibile)),precedente=0,totale=0;
  for(const s of config.irpef.scaglioni){const limite=s.finoA===null?Infinity:s.finoA;const quota=Math.max(0,Math.min(residuo,limite-precedente));totale+=quota*s.aliquota;residuo-=quota;precedente=limite;if(residuo<=0)break;}
  return totale;
 }
 function dipendente(input,config){
  const ral=Math.max(0,finite(input.ral)),contribRate=Math.max(0,finite(input.inpsRate))/100;
  const contrib=ral*contribRate,imponibile=Math.max(0,ral-contrib),irpefLorda=irpef(imponibile,config);
  const regionale=imponibile*Math.max(0,finite(input.regionalRate))/100;
  const comunale=imponibile*Math.max(0,finite(input.municipalRate))/100;
  const tasse=irpefLorda+regionale+comunale,netto=ral-contrib-tasse,mesi=Math.max(1,finite(input.mesi,13));
  return {ral,contributi:contrib,imponibile,irpefLorda,addizionaleRegionale:regionale,addizionaleComunale:comunale,tasse,netto,nettoMensile:netto/mesi,mesi,nota:'IRPEF lorda senza detrazioni/crediti; contributi e addizionali sono input dell’utente. Non è una busta paga.'};
 }
 function forfettario(input){
  const fatturato=Math.max(0,finite(input.fatturato)),coeff=Math.max(0,finite(input.coefficiente))/100,aliquota=Math.max(0,finite(input.aliquota))/100,contribRate=Math.max(0,finite(input.contributiRate))/100,costi=Math.max(0,finite(input.costi));
  const reddito=fatturato*coeff,contributi=reddito*contribRate,baseImposta=Math.max(0,reddito-contributi),imposta=baseImposta*aliquota,accantonamento=(contributi+imposta)/12,disponibile=fatturato-contributi-imposta-costi;
  return {fatturato,reddito,contributi,baseImposta,imposta,costi,disponibile,disponibileMensile:disponibile/12,accantonamentoMensileF24:accantonamento,nota:'Modello indicativo: non applica minimali/massimali, contributi fissi, riduzioni, eccedenze o regole particolari della cassa.'};
 }
 function serieAnni(input){
  const anni=Math.min(20,Math.max(1,Math.floor(finite(input.anni,20)))),iniziale=Math.max(0,finite(input.capitaleIniziale)),versamento=Math.max(0,finite(input.versamentoMensile)),rendimento=finite(input.rendimentoAnnuale)/100,crescita=finite(input.crescitaVersamento)/100;
  let capitale=iniziale;const serie=[];
  for(let anno=1;anno<=anni;anno++){const versamenti=versamento*12*Math.pow(1+crescita,anno-1);capitale=capitale*Math.pow(1+rendimento,1)+versamenti;serie.push({anno,versamentiAnnui:versamenti,capitale});}
  return serie;
 }
 function confronto(input,config){
  const dip=dipendente(input.dipendente,config),coeff=finite(input.coefficiente),aliquota=finite(input.aliquota),contributiRate=finite(input.contributiRate),target=dip.netto;
  let low=0,high=Math.max(1000,finite(input.dipendente.ral)*10);
  const netto=f=>forfettario({fatturato:f,coefficiente:coeff,aliquota,contributiRate,costi:finite(input.costiPiva)}).disponibile;
  for(let i=0;i<80;i++){const mid=(low+high)/2;if(netto(mid)<target)low=mid;else high=mid;}
  const pareggio=high,piva=forfettario({fatturato:pareggio,coefficiente:coeff,aliquota,contributiRate,costi:finite(input.costiPiva)});
  return {dipendente:dip,pareggioFatturato:pareggio,pivaAlPareggio:piva,differenzaNetto:piva.disponibile-target,nota:'Pareggio matematico sulla base degli input. Non valorizza automaticamente TFR, ferie, malattia, costi non inseriti o rischio di impresa.'};
 }
 g.DUECONTI_CALC = Object.freeze({irpef,dipendente,forfettario,serieAnni,confronto});
})(window);