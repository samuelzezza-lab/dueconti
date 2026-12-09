import type {Observation,TargetTable} from "../../src/lib/watchers/types";
export function validateImportRecord(record:Observation,allowedTargets:TargetTable[],allowedHosts:string[]){
 if(!allowedTargets.includes(record.target_table))throw new Error("Target non ammesso per il connettore.");
 const host=new URL(record.fonte_url).hostname;
 if(!allowedHosts.some(h=>host===h||host.endsWith("."+h)))throw new Error("fonte_url fuori dominio autorizzato.");
 const p=record.payload;
 if(record.target_table==="prestazioni"){if(!String(p.nome||"").trim()||!["visita","esame","procedura"].includes(String(p.tipo)))throw new Error("Prestazione: nome e tipo visita/esame obbligatori.");if(record.affidabilita!=="ufficiale")throw new Error("Il nomenclatore deve provenire da una fonte ufficiale.");}
 if(record.target_table==="tempi_attesa"){
  if(!["U","B","D","P"].includes(String(p.classe)))throw new Error("Classe di priorità mancante o non valida.");
  if(!["ex_ante","ex_post"].includes(String(p.tipo_rilevazione)))throw new Error("I tempi devono distinguere ex_ante ed ex_post.");
  if(record.affidabilita==="segnalata_utenti")throw new Error("I tempi non possono provenire da segnalazioni utenti.");
 }
 if(record.target_table==="prezzi_privati"&&record.affidabilita!=="ufficiale")throw new Error("Prezzi privati: ammessi solo listini ufficiali verificati.");
 if(record.target_table==="indicatori"){
  const category=String(p.categoria||"").toLowerCase(),indicator=String(p.indicatore||"").toLowerCase(),note=String(p.nota_metodologica||"").toLowerCase();
  if((category.includes("nido")||category.includes("prima_infanzia"))&&!record.periodo_riferimento.toLowerCase().includes("anno educativo"))throw new Error("Per i nidi indicare sempre l'anno educativo esatto.");
  if((category.includes("giustizia")||category.includes("tribunal"))&&indicator.includes("disposition time")){
   if(!note.includes("(pendenti / definiti) * 365")||!note.includes("stima")||!note.includes("non la durata media effettiva"))throw new Error("Disposition Time: formula e avvertenza metodologica obbligatorie.");
  }
  if((category.includes("pronto")||indicator.includes("pronto soccorso"))&&(p.territorio_tipo!=="struttura"||p.ranking===true))throw new Error("Pronto soccorso: solo indicatori per struttura, senza classifiche.");
 }
}
