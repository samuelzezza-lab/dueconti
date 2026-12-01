/* DueConti — preset senza numeri statistici inventati. */
(function(g){
 'use strict';
 g.DUECONTI_PRESETS = Object.freeze([
  {id:'offerta-lavoro-a-b',titolo:'Confronto due offerte di lavoro',categoria:'lavoro',valori:{ralA:null,ralB:null,oreSettimanaliA:null,oreSettimanaliB:null,speseMensiliA:null,speseMensiliB:null,crescitaAnnuaA:0,crescitaAnnuaB:0},tipoDato:'esempio_modificabile',fonte:'Nessuna fonte statistica: tutti i valori devono essere inseriti dall’utente',nota:'Scenario vuoto per confrontare offerte reali. Crescita impostata a zero finché non viene modificata.'},
  {id:'citta-a-b',titolo:'Confronto costo della vita tra due città',categoria:'costo-vita',valori:{nettoMensileA:null,nettoMensileB:null,affittoA:null,affittoB:null,utenzeA:null,utenzeB:null,trasportiA:null,trasportiB:null},tipoDato:'esempio_modificabile',fonte:'Nessun costo medio precompilato; inserire dati personali o valori documentati',nota:'Non vengono presentati affitti o tariffe come medie ufficiali.'},
  {id:'auto-elettrica-benzina',titolo:'Auto elettrica vs benzina',categoria:'mobilita',valori:{kmAnnui:null,consumoElettrica:null,prezzoEnergia:null,consumoBenzina:null,prezzoBenzina:null},tipoDato:'esempio_modificabile',fonte:'Prezzi e consumi da inserire o documentare con ARERA/MIMIT e scheda tecnica del veicolo',nota:'Nessun prezzo carburante o consumo preimpostato.'},
  {id:'abitudini',titolo:'Costo delle abitudini',categoria:'spese',valori:{spesaSettimanale:null},tipoDato:'esempio_modificabile',fonte:'Valore inserito dall’utente',nota:'Il costo-opportunità è calcolato solo dal valore e dal rendimento ipotetico scelti dall’utente.'}
 ]);
})(window);