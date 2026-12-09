export type PrezzoCitta = { comuneIstatCode:string; prestazioneId:string; prezzo:number; verificato:boolean; approvato:boolean; fonte:"struttura"|"utente"; regime?: "privato"|"alpi" };
export type AggregatoCitta = { stato:"disponibile"; minimo:number; mediana:number; massimo:number; campione:number } | { stato:"non_rilevato"; messaggio:string };
export function aggregaPrezziComune(rows:PrezzoCitta[],comuneIstatCode:string,prestazioneId:string,regime:"privato"|"alpi"):AggregatoCitta {
 const values=rows.filter(r=>r.comuneIstatCode===comuneIstatCode&&r.prestazioneId===prestazioneId&&r.verificato&&r.approvato&&r.fonte==="struttura"&&r.regime===regime&&Number.isFinite(r.prezzo)&&r.prezzo>0).map(r=>r.prezzo).sort((a,b)=>a-b);
 if(!values.length)return {stato:"non_rilevato",messaggio:"Prezzo non ancora rilevato in questo Comune"};
 const mid=Math.floor(values.length/2),mediana=values.length%2?values[mid]:(values[mid-1]+values[mid])/2;
 return {stato:"disponibile",minimo:values[0],mediana,massimo:values[values.length-1],campione:values.length};
}
