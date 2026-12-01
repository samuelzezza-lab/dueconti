/* Registro unico delle affiliazioni DueConti.
 * Inserire solo URL HTTPS reali forniti dal programma partner.
 * Un box viene mostrato solo se active=true, URL valido e contenuti completi.
 */
(function(g){'use strict';
const disclosure='Link promozionale / affiliazione: DueConti potrebbe ricevere una commissione senza costi aggiuntivi per te. Verifica sempre condizioni, costi e fogli informativi ufficiali.';
g.DUECONTI_AFFILIATES=Object.freeze({
 annoRiferimento:2026,disclosure,
 placements:Object.freeze({
  salary:{active:false,name:'',description:'',url:'',cta:'Scopri il servizio'},
  piva:{active:false,name:'',description:'',url:'',cta:'Scopri il servizio'},
  compare:{active:false,name:'',description:'',url:'',cta:'Scopri il servizio'},
  mobility:{active:false,name:'',description:'',url:'',cta:'Scopri il servizio'},
  projection:{active:false,name:'',description:'',url:'',cta:'Scopri il servizio'},
  bivio:{active:false,name:'',description:'',url:'',cta:'Scopri il servizio'},
  home:{active:false,name:'',description:'',url:'',cta:'Scopri il servizio'}
 }),
 regole:{rel:'sponsored nofollow noopener',soloDopoVerifica:true,calcoliIndipendenti:true}
});
})(window);
