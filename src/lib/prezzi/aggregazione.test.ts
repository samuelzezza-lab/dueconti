import {describe,it,expect} from "vitest";
import {aggregaPrezziComune} from "./aggregazione";
const row=(prezzo:number,extra:Partial<Parameters<typeof aggregaPrezziComune>[0][number]>={})=>({comuneIstatCode:"001272",prestazioneId:"p1",prezzo,verificato:true,approvato:true,fonte:"struttura" as const,regime:"privato" as const,...extra});
describe("aggregaPrezziComune",()=>{
 it("calcola min mediana max e campione",()=>expect(aggregaPrezziComune([row(100),row(80),row(120)],"001272","p1","privato")).toEqual({stato:"disponibile",minimo:80,mediana:100,massimo:120,campione:3}));
 it("usa mediana aritmetica per campione pari",()=>expect(aggregaPrezziComune([row(80),row(100)],"001272","p1","privato")).toMatchObject({mediana:90}));
 it("non mescola tariffe ALPI e private",()=>expect(aggregaPrezziComune([row(60,{regime:"alpi"})],"001272","p1","privato").stato).toBe("non_rilevato"));
 it("include segnalazioni utente solo dopo verifica e approvazione",()=>expect(aggregaPrezziComune([row(75,{fonte:"utente"})],"001272","p1","privato")).toMatchObject({stato:"disponibile",minimo:75,campione:1}));
 it("non inventa zeri o prezzi mancanti",()=>expect(aggregaPrezziComune([],"001272","p1","privato")).toEqual({stato:"non_rilevato",messaggio:"Prezzo non ancora rilevato in questo Comune"}));
 it("esclude prezzi non verificati, non approvati o di altro comune",()=>expect(aggregaPrezziComune([row(90,{verificato:false}),row(50,{comuneIstatCode:"001273"})],"001272","p1","privato").stato).toBe("non_rilevato"));
});
