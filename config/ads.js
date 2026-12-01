/* Configurazione annunci: nessuno script pubblicitario viene caricato finché
 * publisherId e CMP certificata Google/TCF non sono configurati e verificati.
 * Gli slot mantengono fallback editoriali per evitare riquadri vuoti.
 */
(function(g){'use strict';g.DUECONTI_ADS=Object.freeze({
 publisherId:'',
 scriptEnabled:false,
 cmpConfigured:false,
 slots:[
  {id:'home-inline',format:'responsive',minHeight:100,fallback:'Altri strumenti gratuiti'},
  {id:'tool-after-result',format:'responsive',minHeight:100,fallback:'Continua a usare gli strumenti DueConti'}
 ],
 analytics:{enabled:false,requireConsent:true}
});})(window);
