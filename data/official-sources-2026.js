(()=>{'use strict';
const links={
 irpef:'https://www.normattiva.it/atto/caricaDettaglioAtto?atto.articolo.numero=11&atto.codiceRedazionale=26G00131&atto.dataPubblicazioneGazzetta=2026-07-03',
 tuir:'https://www.normattiva.it/atto/caricaDettaglioAtto?atto.articolo.numero=13&atto.articolo.sottoArticolo=1&atto.articolo.tipoArticolo=0&atto.codiceRedazionale=086U0917&atto.dataPubblicazioneGazzetta=1986-12-31',
 cuneo:'https://www.agenziaentrate.gov.it/portale/web/guest/lavoro-dipendente-e-pensioni',
 mef:'https://www1.finanze.gov.it/finanze2/dipartimentopolitichefiscali/fiscalitalocale/addregirpef/addregirpef.php?anno=2026',
 mefComuni:'https://www1.finanze.gov.it/finanze2/dipartimentopolitichefiscali/fiscalitalocale/nuova_at/dati/download.htm?anno=2026',
 forfettario:'https://infoprecompilata.agenziaentrate.gov.it/portale/documents/d/guest/pf3_istruzioni_2026.pdf',
 lm:'https://infoprecompilata.agenziaentrate.gov.it/portale/web/guest/quadro-lm',
 inpsArt:'https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.02.gestioni-artigiani-e-commercianti-i-contributi-per-il-2026.html',
 inpsGs:'https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.02.gestione-separata-le-aliquote-contributive-per-il-2026.html',
 inpsDates:'https://www.inps.it/it/it/dettaglio-approfondimento.schede-informative.49847.aliquote-e-contributi-artigiani.html',
 mimit:'https://carburanti.mise.gov.it/',
 arera:'https://www.arera.it/comunicati-stampa/dettaglio/elettricita-maggior-tutela-373-nel-iv-trimestre-2026-per-i-clienti-vulnerabili',
 aci:'https://www.aci.it/servizi/calcolo-costi-chilometrici/',
 ivass:'https://www.ivass.it/',
 omi:'https://www1.agenziaentrate.gov.it/servizi/geopoi_omi/index.htm',
 omiHelp:'https://telematici.agenziaentrate.gov.it/pdf/guidaFornitureOMI.pdf',
 bank:'https://statistiche.bancaditalia.it/',
 mur:'https://www.mur.gov.it/it/aree-tematiche/universita/studenti-diritto-allo-studio-e-residenze/diritto-allo-studio',
 edisu:'https://www.edisu.piemonte.it/novita/notices/richiesta-benefici-202627-pubblicazione-bando-di-concorso-e-avvio-procedura',
 istat:'https://www.istat.it/comunicato-stampa/prezzi-al-consumo-ottobre-2026/',
 foi:'https://www.istat.it/notizia/indice-dei-prezzi-per-le-rivalutazioni-monetarie/',
 bce:'https://www.ecb.europa.eu/stats/macroeconomic_and_sectoral/hicp/html/index.en.html'
};
const a=(url,label)=>'<a href="'+url+'" target="_blank" rel="noopener">'+label+'</a>';
const page=location.pathname.split('/').pop();
const blocks={
 'stipendio-netto.html':{title:'Netto in Busta · fonti e dati',html:'<p><b>Riferimenti 2026:</b> '+a(links.irpef,'scaglioni IRPEF nel TUIR')+', '+a(links.tuir,'detrazioni da lavoro')+', '+a(links.cuneo,'riduzione del cuneo fiscale')+' e '+a(links.mef,'addizionali regionali MEF')+'.</p><p><b>Da inserire o verificare:</b> contributi effettivi dal cedolino, addizionale comunale nell’archivio '+a(links.mefComuni,'MEF')+', domicilio fiscale ed eventuali agevolazioni. Il calcolo non riproduce trattamento integrativo, familiari, premi, benefit, conguagli e tutte le agevolazioni locali.</p><p>Le misure del cuneo fino a 20.000 € e l’ulteriore detrazione tra 20.000 e 40.000 € sono stimate con ipotesi di lavoro per l’intero anno e senza altri redditi: verifica la CU e la dichiarazione.</p>'},
 'partita-iva.html':{title:'Forfettario & F24 · fonti e dati',html:'<p><b>Riferimenti 2026:</b> '+a(links.lm,'Agenzia delle Entrate, quadro LM')+' e '+a(links.forfettario,'istruzioni ufficiali Redditi PF 2026')+' per requisiti, soglia ordinaria di 85.000 €, uscita immediata oltre 100.000 € e coefficienti di redditività. Il 5% è applicabile solo se ricorrono i requisiti di legge; il 15% è l’aliquota ordinaria.</p><p><b>Contributi:</b> '+a(links.inpsArt,'INPS Artigiani e Commercianti')+' e '+a(links.inpsGs,'INPS Gestione Separata')+'. Per le Casse professionali prevalgono regolamento e aliquote della propria Cassa.</p><p><b>Da inserire:</b> coefficiente ATECO, gestione, aliquota della Cassa se presente, costi effettivi e agevolazioni spettanti. Le scadenze e gli importi F24 vanno controllati nel '+a(links.inpsDates,'calendario INPS')+' e nel Cassetto previdenziale: il sito non sostituisce il modello F24 personalizzato.</p>'},
 'confronto.html':{title:'Dipendente vs P.IVA · fonti e dati',html:'<p>La parte da dipendente riutilizza le regole 2026 di '+a(links.irpef,'IRPEF')+', '+a(links.tuir,'detrazioni')+', '+a(links.cuneo,'cuneo fiscale')+' e '+a(links.mef,'addizionali MEF')+'; la parte forfettaria riutilizza '+a(links.lm,'requisiti e aliquote del regime')+' e '+a(links.inpsArt,'contributi INPS')+'.</p><p><b>Valori personali, non tariffe ufficiali:</b> costi della P.IVA, coefficiente ATECO, contributi, TFR, ferie/malattia e welfare. TFR e benefit non sono stimati automaticamente: inserisci gli importi effettivi. Il pareggio resta una simulazione semplificata.</p>'},
 'mobilita.html':{title:'Auto, Casa & Atenei · fonti e dati',html:'<h3>Auto</h3><p>'+a(links.mimit,'MIMIT, Osservaprezzi carburanti')+' per i prezzi comunicati dai distributori; '+a(links.arera,'ARERA')+' per i prezzi regolati dell’energia; '+a(links.aci,'ACI')+' per i costi chilometrici dei veicoli e '+a(links.ivass,'IVASS')+' per informazioni assicurative. Il prezzo ARERA di tutela riguarda clienti domestici vulnerabili, non è una tariffa per ricariche pubbliche. Consumi, bollo, assicurazione, manutenzione e ricarica restano valori personali.</p><h3>Casa e mutuo</h3><p>'+a(links.omi,'Agenzia delle Entrate, quotazioni OMI')+' per zona, tipologia e semestre; le quotazioni sono intervalli indicativi, non una perizia. '+a(links.bank,'Banca d’Italia, statistiche sui tassi dei nuovi mutui')+' offre dati di mercato aggregati: TAN, TAEG e rata del tuo preventivo vanno inseriti dall’utente.</p><h3>Atenei e diritto allo studio</h3><p>'+a(links.mur,'MUR, diritto allo studio')+', regolamenti tasse e ISEE pubblicati dal singolo ateneo, e '+a(links.edisu,'EDISU Piemonte, bando 2026/27')+' o l’ente regionale competente. Rette, soglie, borse e alloggi non sono universali: inserisci gli importi del tuo anno accademico e del tuo ente.</p>'},
 'proiezioni.html':{title:'Futuro 1–20 Anni · fonti e dati',html:'<p>Per confrontare i dati storici puoi consultare '+a(links.istat,'ISTAT, prezzi al consumo')+', '+a(links.foi,'ISTAT, indice FOI')+', '+a(links.bank,'Banca d’Italia, serie statistiche')+' e '+a(links.bce,'BCE, dati armonizzati sui prezzi')+'. Il calcolo non trasforma l’inflazione storica in una previsione.</p><p><b>Rendimenti futuri, inflazione futura e crescita dei versamenti:</b> sono ipotesi inserite dall’utente e modificabili. Non sono tassi ufficiali, previsioni né rendimenti garantiti.</p>'},
 'bivio-vita.html':{title:'Scelte & Bivi · fonti e dati',html:'<p>Il confronto usa i valori che inserisci. Se scegli una categoria con dati pubblici, consulta la fonte ufficiale pertinente: '+a(links.mimit,'MIMIT per carburanti')+', '+a(links.arera,'ARERA per energia')+', '+a(links.omi,'OMI per immobili')+', '+a(links.bank,'Banca d’Italia per tassi')+', '+a(links.istat,'ISTAT per prezzi')+'.</p><p>Abbonamenti, prezzi commerciali, spese ricorrenti, utilizzi e costi iniziali non vengono riempiti con tariffe inventate: restano tuoi valori. Gli esempi sono solo scenari dimostrativi.</p>'}
};
document.addEventListener('DOMContentLoaded',()=>{
 const cfg=blocks[page];if(!cfg)return;
 const main=document.querySelector('main.page');if(!main||main.querySelector('.official-sources'))return;
 const section=document.createElement('section');section.className='official-sources';section.innerHTML='<details><summary>'+cfg.title+' · apri i riferimenti ufficiali</summary><div class="official-sources-content">'+cfg.html+'<p class="source-year"><b>Dataset attivo:</b> 2026. I dati 2027 saranno inseriti solo dopo pubblicazione e verifica delle norme e dei dataset definitivi. <a href="metodologia.html">Fonti & Metodologia</a>.</p></div></details>';
 const anchor=main.querySelector('.reference-note')||main.querySelector('.tool-intro')||main.querySelector('h1');
 (anchor||main.firstElementChild).insertAdjacentElement('afterend',section);
});
})();