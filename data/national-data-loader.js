(function(g){'use strict';
const API='https://cruscotto-italia.dati.gov.it/data/';
const territoryCache=new Map();
const meta={fonti:{comuni:'ISTAT – Elenco comuni italiani, aggiornamento 2026',universita:'MUR – USTAT, catalogo atenei',omi:'Agenzia delle Entrate – OMI via Cruscotto Italia/AgID',carburanti:'MIMIT – OsservaPrezzi Carburanti via Cruscotto Italia/AgID'},stati:['ufficiale_verificato','dataset_locale_da_aggiornare','inserito_dall_utente']};
async function json(url){const r=await fetch(url,{headers:{Accept:'application/json'}});if(!r.ok)throw new Error('Fonte non raggiungibile ('+r.status+')');return r.json();}
async function cataloghi(){const [m,u]=await Promise.all([json('data/municipalities-2026.json'),json('data/universities-2026.json')]);return {comuni:m.comuni||[],atenei:u.atenei||[],metadata:{comuni:m.metadata,atenei:u.metadata}};}
async function territorio(codice){if(!/^\d{6}$/.test(String(codice)))throw new Error('Codice ISTAT comunale non valido.');if(territoryCache.has(codice))return territoryCache.get(codice);const [omi,carburanti]=await Promise.allSettled([json(API+'omi/'+codice+'.json'),json(API+'carburanti/'+codice+'.json')]);const result={omi:omi.status==='fulfilled'?omi.value:null,carburanti:carburanti.status==='fulfilled'?carburanti.value:null,errori:{omi:omi.status==='rejected'?omi.reason.message:null,carburanti:carburanti.status==='rejected'?carburanti.reason.message:null}};territoryCache.set(codice,result);return result;}
function stato(d){if(!d)return 'dataset_locale_da_aggiornare';return d._source||d._generated_at||d._data_period?'ufficiale_verificato':'dataset_locale_da_aggiornare';}
function metaDato(d,fonte){return {fonte:d&&d._source?d._source:fonte,annoRiferimento:d?d._anno_riferimento||d._data_period||'non dichiarato':'non disponibile',dataAggiornamento:d&&d._generated_at?d._generated_at:null,stato:stato(d)};}
g.DUECONTI_NATIONAL={meta,cataloghi,territorio,metaDato};
})(window);