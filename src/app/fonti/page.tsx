import Link from "next/link";
import {EditorialHeader,EditorialFooter} from "@/components/editorial-navigation";
export const metadata={title:"Fonti e metodo",description:"Fonti, criteri e limiti con cui Samuel organizza informazioni, offerte e contenuti pratici."};
const sources=[
 ["ISTAT","Dati e statistiche","Prezzi al consumo, inflazione, famiglie e statistiche ufficiali.","https://www.istat.it/","Contesto statistico"],
 ["ARERA","Energia e servizi","Informazioni e tutela per consumatori di energia, gas, acqua e rifiuti.","https://www.arera.it/","Riferimenti istituzionali"],
 ["Ministero delle Imprese e del Made in Italy","Consumatori","Informazioni sul mercato e tutela dei consumatori.","https://www.mimit.gov.it/","Riferimenti istituzionali"],
 ["ENEA","Energia","Ricerca, efficienza energetica e uso consapevole dell’energia.","https://www.enea.it/","Approfondimenti"],
 ["CREA","Alimentazione","Ricerca e documentazione su alimentazione, alimenti e nutrizione.","https://www.crea.gov.it/","Approfondimenti"],
 ["Ministero della Salute","Salute e sicurezza","Indicazioni istituzionali su salute e sicurezza alimentare.","https://www.salute.gov.it/","Riferimenti istituzionali"],
 ["Your Europe","Diritti dei consumatori","Informazioni UE su acquisti, garanzie e diritti dei consumatori.","https://europa.eu/youreurope/citizens/consumers/","Normativa e diritti"],
 ["Normattiva","Normativa","Testi normativi italiani consultabili per verificare disposizioni e aggiornamenti.","https://www.normattiva.it/","Testi normativi"],
 ["Prezzi in Vista","Offerte e volantini","Servizio esterno consultato per offerte e volantini promozionali dei punti vendita.","https://www.prezzinvista.it/","Fonte commerciale"],
 ["OpenStreetMap","Mappe e punti vendita","Dati cartografici collaborativi per rappresentare luoghi e punti vendita; la copertura può essere incompleta.","https://www.openstreetmap.org/copyright","Dati cartografici"]
];
const types=[
 ["Dato da una fonte","Fonte identificabile","Informazione collegata a un ente, documento o servizio esterno. Va letta considerando provenienza, ambito e data."],
 ["Offerta o prezzo commerciale","Condizioni variabili","Un prezzo promozionale può dipendere da negozio, periodo, formato, quantità minima o carta fedeltà."],
 ["Stima","Valore indicativo","Un calcolo basato su ipotesi e dati disponibili. Non è un prezzo certo, un preventivo o una promessa di risparmio."]
];
export default function Fonti(){return <main className="samuel-info-page"><EditorialHeader/>
 <div className="samuel-info-container">
  <section className="samuel-info-hero"><div className="samuel-info-eyebrow"><i/> TRASPARENZA / FONTI E METODO</div><h1>Le informazioni<br/><em>devono essere verificabili.</em></h1><p>Qui trovi i riferimenti per controllare i contenuti di Samuel, come distinguiamo dati e stime e quali limiti teniamo presenti.</p><div className="samuel-info-meta"><span>FONTI IDENTIFICABILI</span><b>·</b><span>CONDIZIONI ESPLICITE</span><b>·</b><span>LIMITI DICHIARATI</span></div></section>
  <section className="samuel-info-split"><div className="samuel-info-label">01 / IL NOSTRO METODO</div><div><h2>Non tutte le informazioni<br/><em>significano la stessa cosa.</em></h2><p>Un prezzo in un volantino, una statistica nazionale e una stima calcolata non sono intercambiabili. Samuel mantiene chiara la differenza, così puoi capire cosa stai guardando e quanto puoi farci affidamento.</p></div></section>
  <section className="samuel-info-type-grid">{types.map(([t,tag,d],i)=><article key={t}><small>0{i+1} · {tag}</small><h3>{t}</h3><p>{d}</p></article>)}</section>
  <section className="samuel-info-section"><div className="samuel-info-section-head"><div><div className="samuel-info-label">02 / RIFERIMENTI</div><h2>Le fonti da cui partire.</h2></div><p>{sources.length} risorse consultabili per approfondire dati, regole, prezzi e informazioni.</p></div><div className="samuel-info-source-list">{sources.map(([name,cat,desc,url,scope],i)=><article key={name}><span className="samuel-info-source-no">{String(i+1).padStart(2,"0")}</span><div><small>{cat}</small><h3>{name}</h3><p>{desc}</p></div><aside><small>{scope}</small><a href={url} target="_blank" rel="noopener noreferrer">Apri fonte <b>↗</b></a></aside></article>)}</div><p className="samuel-info-footnote">La presenza in questo elenco non significa che ogni fonte alimenti in tempo reale tutte le funzioni di Samuel, né che gli enti citati abbiano revisionato o approvato il progetto.</p></section>
  <section className="samuel-info-section"><div className="samuel-info-label">03 / CRITERI DI LETTURA</div><h2>Come valutare un’informazione.</h2><div className="samuel-info-rules">{[["Provenienza","Chi pubblica il dato? Un ente pubblico, un venditore, un servizio esterno o un calcolo interno?"],["Data e contesto","A quale periodo, luogo, prodotto o condizione si riferisce? Un dato senza contesto può essere fuorviante."],["Limiti","Ci sono condizioni, quantità minime, tessere fedeltà o elementi non verificabili? Devono essere dichiarati."]].map(([t,d],i)=><article key={t}><b>0{i+1}</b><div><h3>{t}</h3><p>{d}</p></div></article>)}</div></section>
  <aside className="samuel-info-notice"><b>Una nota importante</b><p>Le offerte e i prezzi possono cambiare e le fonti esterne possono non essere aggiornate o complete. Prima di acquistare, verifica sempre le condizioni applicate dal punto vendita. Per norme, tariffe e indicazioni specialistiche, fai riferimento al documento ufficiale aggiornato.</p></aside>
  <section className="samuel-info-cta"><div><small>CONOSCI IL PROGETTO</small><h2>Trasparenza sul metodo.<br/><em>Chiarezza nell’utilizzo.</em></h2></div><Link href="/chi-siamo">Scopri chi siamo <b>→</b></Link></section>
 </div><EditorialFooter/></main>}
