/* DueConti — parametri fiscali centralizzati.
 * Aggiornato: 2026-12-01. Applicabilità: leggere le note, nessuna aliquota generica.
 * Le aliquote IRPEF sono normative; contributi individuali, addizionali e coefficienti
 * non sono generalizzabili e vengono richiesti all'utente finché non è disponibile
 * una tabella ufficiale specifica per posizione/territorio.
 */
(function(g){
  'use strict';
  g.DUECONTI_TAX_CONFIG = Object.freeze({
    annoRiferimento: 2026,
    dataUltimoAggiornamento: '2026-12-01',
    irpef: {
      tipoDato: 'fonte_ufficiale',
      fonte: 'Legge 30 dicembre 2025 n.199; Normattiva, D.Lgs. 19 giugno 2026 n.117, art. 11',
      scaglioni: [
        { finoA: 28000, aliquota: 0.23 },
        { finoA: 50000, aliquota: 0.33 },
        { finoA: null, aliquota: 0.43 }
      ],
      nota: 'Aliquote marginali IRPEF nazionali 2026. Non include detrazioni, crediti, trattamento integrativo o addizionali.'
    },
    previdenza: {
      dipendente: {
        aliquota: null,
        tipoDato: 'esempio_modificabile',
        fonte: 'INPS e CCNL applicabile; aliquota a carico del lavoratore variabile per settore e posizione',
        nota: 'Inserire l’aliquota effettiva del proprio cedolino o verificata per il proprio CCNL.'
      },
      gestioneSeparataProfessionisti: {
        aliquotaNonAssicuratiNonPensionati: 0.2607,
        aliquotaAssicuratiAltroveOPensionati: 0.24,
        tipoDato: 'fonte_ufficiale',
        fonte: 'INPS, Circolare n. 8/2026 — aliquote Gestione Separata 2026',
        nota: 'Applicabili esclusivamente alle categorie indicate; non usare per artigiani, commercianti o casse.'
      },
      artigianiCommercianti: {
        aliquotaArtigiani: 0.24,
        aliquotaCommercianti: 0.2448,
        tipoDato: 'fonte_ufficiale',
        fonte: 'INPS, Circolare n. 14/2026',
        nota: 'Minimali, massimali e contributi fissi incidono sul calcolo: non basta moltiplicare il reddito per l’aliquota.'
      }
    },
    forfettario: {
      aliquotaStartup: 0.05,
      aliquotaOrdinaria: 0.15,
      aliquoteImposta: [
        { valore: 0.05, etichetta: '5% (solo se spettante)', tipoDato: 'fonte_ufficiale' },
        { valore: 0.15, etichetta: '15% ordinaria', tipoDato: 'fonte_ufficiale' }
      ],
      tipoDato: 'fonte_ufficiale',
      fonte: 'Legge 190/2014, art. 1 commi 54-89 e successive modifiche; Agenzia delle Entrate',
      nota: 'Il 5% richiede requisiti di legge. Coefficiente ATECO e gestione previdenziale vanno verificati sul caso concreto.',
      coefficienteAteco: null
    },
    addizionali: {
      aliquotaRegionale: null,
      aliquotaComunale: null,
      tipoDato: 'dato_da_verificare_per_territorio',
      fonte: 'Dipartimento delle Finanze — archivi ufficiali addizionali regionali e comunali 2026',
      nota: 'Non esiste un’aliquota unica nazionale: dipende da regione, comune, scaglioni ed eventuali esenzioni.'
    },
    tfr: {
      rivalutazione: null,
      tipoDato: 'dato_da_verificare',
      fonte: 'Art. 2120 Codice civile e indici ISTAT FOI',
      nota: 'La rivalutazione effettiva dipende dall’indice ISTAT annuale e dalla componente fissa prevista dalla legge.'
    },
    fonti: [
      { nome: 'Normattiva — D.Lgs. 19 giugno 2026 n.117, art. 11', url: 'https://www.normattiva.it/atto/caricaDettaglioAtto?atto.articolo.numero=11&atto.articolo.tipoArticolo=1&atto.codiceRedazionale=26G00131&atto.dataPubblicazioneGazzetta=2026-07-03&tabID=0.1&title=lbl.dettaglioAtto' },
      { nome: 'INPS — Gestione Separata 2026, Circolare 8/2026', url: 'https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.02.gestione-separata-le-aliquote-contributive-per-il-2026.html' },
      { nome: 'INPS — Artigiani e commercianti 2026, Circolare 14/2026', url: 'https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.02.gestioni-artigiani-e-commercianti-i-contributi-per-il-2026.html' },
      { nome: 'Dipartimento Finanze — addizionale regionale', url: 'https://www1.finanze.gov.it/finanze2/dipartimentopolitichefiscali/fiscalitalocale/addregirpef/download/tabella.htm' },
      { nome: 'Dipartimento Finanze — addizionale comunale', url: 'https://www1.finanze.gov.it/finanze2/dipartimentopolitichefiscali/fiscalitalocale/nuova_addcomirpef/download/tabella.htm' }
    ]
  });
})(window);