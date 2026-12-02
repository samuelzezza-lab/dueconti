/* MEF – addizionali regionali IRPEF 2026. Aliquote progressive non ridotte a una media. */
(function(g){'use strict';
const mef='https://www1.finanze.gov.it/finanze2/dipartimentopolitichefiscali/fiscalitalocale/addregirpef/addregirpef.php';
const mk=(nome,reg,scaglioni,nota='',extra={})=>({nome,codiceMEF:reg,aliquotaUnica:scaglioni&&scaglioni.length===1?scaglioni[0].aliquota:null,aliquotePerScaglione:scaglioni,esenzione:extra.esenzione||null,agevolazioni:extra.agevolazioni||null,regolaSpeciale:extra.regolaSpeciale||null,tipoDato:scaglioni?'ufficiale_2026':'esempio_modificabile',fonte:'MEF – Dipartimento delle Finanze, aliquote regionali IRPEF 2026',url:reg?mef+'?anno=2026&reg='+reg:'https://www1.finanze.gov.it/finanze2/dipartimentopolitichefiscali/fiscalitalocale/addregirpef/download/tabella.htm',nota});
const b1=[{finoA:15000,aliquota:1.67},{finoA:28000,aliquota:1.67},{finoA:50000,aliquota:2.87},{finoA:null,aliquota:3.33}];
const b2=[{finoA:15000,aliquota:1.73},{finoA:28000,aliquota:2.96},{finoA:50000,aliquota:3.20},{finoA:null,aliquota:3.33}];
g.DUECONTI_REGIONS_2026=Object.freeze({annoRiferimento:2026,dataFonte:'2026-06-19',fonte:'MEF – Dipartimento delle Finanze, archivio addizionali regionali IRPEF 2026',url:'https://www1.finanze.gov.it/finanze2/dipartimentopolitichefiscali/fiscalitalocale/addregirpef/download/tabella.htm',notaGenerale:'Le aliquote sono progressive per scaglioni. Esenzioni, detrazioni e agevolazioni regionali possono modificare l’imposta dovuta: il motore applica le aliquote base e non tutte le agevolazioni personali.',regioni:[
mk('Abruzzo','01',[{finoA:28000,aliquota:1.67},{finoA:50000,aliquota:2.87},{finoA:null,aliquota:3.33}]),
mk('Basilicata','02',[{finoA:null,aliquota:1.23}]),
mk('Calabria','04',[{finoA:null,aliquota:1.73}]),
mk('Campania','05',b2,'Detrazione per carichi di famiglia prevista dalla normativa regionale.'),
mk('Emilia-Romagna','06',[{finoA:15000,aliquota:1.33},{finoA:28000,aliquota:1.93},{finoA:50000,aliquota:2.78},{finoA:null,aliquota:3.33}]),
mk('Friuli-Venezia Giulia','07',[{finoA:15000,aliquota:.70},{finoA:null,aliquota:1.23}],'Fino a 15.000 € l’aliquota ridotta è 0,70%; oltre 15.000 € 1,23% sull’intero imponibile.'),
mk('Lazio','08',[{finoA:15000,aliquota:1.73},{finoA:null,aliquota:3.33}],'Per il 2026: 1,73% sull’intero imponibile fino a 28.000 €; oltre 28.000 €, 3,33% sulla quota oltre 15.000 € più 259,50 €; detrazione di 60 € tra 28.001 e 30.000 €.',{regolaSpeciale:'lazio_2026'}),
mk('Liguria','09',[{finoA:28000,aliquota:1.23},{finoA:50000,aliquota:3.18},{finoA:null,aliquota:3.23}]),
mk('Lombardia','10',[{finoA:15000,aliquota:1.23},{finoA:28000,aliquota:1.58},{finoA:50000,aliquota:1.72},{finoA:null,aliquota:1.73}]),
mk('Marche','11',[{finoA:15000,aliquota:1.23},{finoA:28000,aliquota:1.53},{finoA:50000,aliquota:1.70},{finoA:null,aliquota:1.73}],'Agevolazioni per contribuenti con figli con disabilità.'),
mk('Molise','12',[{finoA:15000,aliquota:2.03},{finoA:28000,aliquota:2.23},{finoA:50000,aliquota:3.63},{finoA:null,aliquota:3.63}]),
mk('Piemonte','13',[{finoA:15000,aliquota:1.62},{finoA:28000,aliquota:2.68},{finoA:50000,aliquota:3.31},{finoA:null,aliquota:3.33}],'Previste detrazioni regionali per specifici carichi familiari.'),
mk('Puglia','14',[{finoA:15000,aliquota:1.33},{finoA:28000,aliquota:2.13},{finoA:50000,aliquota:3.23},{finoA:null,aliquota:3.33}],'Archivio MEF riporta più delibere 2026: è stato preso come riferimento l’atto pubblicato il 29/05/2026; verificare eventuali aggiornamenti.'),
mk('Sardegna','15',[{finoA:null,aliquota:1.23}],'Previste detrazioni per specifiche condizioni familiari e di reddito.'),
mk('Sicilia','16',[{finoA:null,aliquota:1.23}]),
mk('Toscana','17',[{finoA:15000,aliquota:1.42},{finoA:28000,aliquota:1.43},{finoA:50000,aliquota:3.32},{finoA:null,aliquota:3.33}]),
mk('Trentino-Alto Adige','',null,'Il territorio è articolato nelle Province autonome di Trento e Bolzano, con regole proprie: selezionare la provincia e verificare la delibera vigente.'),
mk('Umbria','19',[{finoA:15000,aliquota:1.73},{finoA:28000,aliquota:3.02},{finoA:50000,aliquota:3.12},{finoA:null,aliquota:3.33}],'Agevolazioni regionali possono neutralizzare maggiorazioni e prevedere detrazioni per specifiche fasce.'),
mk('Valle d’Aosta','20',[{finoA:null,aliquota:1.23}],'Esenzione indicata per redditi fino a 15.000 €; sopra soglia aliquota ordinaria sull’intero imponibile.'),
mk('Veneto','21',[{finoA:null,aliquota:1.23}],'Aliquota agevolata 0,9% per specifiche condizioni di disabilità e reddito.')
]});})(window);