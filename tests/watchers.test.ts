import {describe,it,expect} from "vitest";
import {parseOfficialFeed} from "../src/lib/watchers/feed";
import type {WatcherDefinition} from "../src/lib/watchers/types";
const base:WatcherDefinition={key:"agenas",label:"AGENAS",allowedHosts:["agenas.gov.it"],allowedTargets:["tempi_attesa","indicatori"],envUrl:"URL",envSourceId:"ID"};
const good=[{entity_key:"prest-1|Piemonte|B|2026-Q3",target_table:"tempi_attesa",payload:{classe:"B",tipo_rilevazione:"ex_ante",mediana_giorni:14,p75_giorni:20},affidabilita:"ufficiale",fonte_url:"https://agenas.gov.it/dataset.csv",periodo_riferimento:"2026-Q3"}];
describe("Radar Watchdog feed validation",()=>{
 it("accepts a normalized HTTPS waiting-time record with explicit measurement type",()=>{expect(parseOfficialFeed(JSON.stringify(good),"application/json",base)).toHaveLength(1);});
 it("rejects a record with an unapproved target table",()=>{expect(()=>parseOfficialFeed(JSON.stringify([{...good[0],target_table:"conti_bancari"}]),"application/json",base)).toThrow();});
 it("rejects source URLs outside the official allowlist",()=>{expect(()=>parseOfficialFeed(JSON.stringify([{...good[0],fonte_url:"https://example.org/data.csv"}]),"application/json",base)).toThrow();});
 it("rejects waiting data without ex-ante/ex-post classification",()=>{expect(()=>parseOfficialFeed(JSON.stringify([{...good[0],payload:{classe:"B",mediana_giorni:14}}]),"application/json",base)).toThrow();});
 it("keeps estimated waiting data distinct from official data",()=>{const r=parseOfficialFeed(JSON.stringify([{...good[0],affidabilita:"stimata"}]),"application/json",base);expect(r[0].affidabilita).toBe("stimata");});
 it("rejects nursery indicators without the educational year",()=>{const r={entity_key:"nidi|Torino|2023",target_table:"indicatori",payload:{categoria:"asili_nido",territorio_tipo:"comune",indicatore:"copertura",valore:33},affidabilita:"ufficiale",fonte_url:"https://agenas.gov.it/nidi.csv",periodo_riferimento:"2023"};expect(()=>parseOfficialFeed(JSON.stringify([r]),"application/json",base)).toThrow();});
 it("requires the formula and caveat for disposition time",()=>{const r={entity_key:"tribunale|Torino|2025",target_table:"indicatori",payload:{categoria:"giustizia",territorio_tipo:"tribunale",indicatore:"Disposition Time",valore:300,nota_metodologica:"Stima dei tempi"},affidabilita:"ufficiale",fonte_url:"https://agenas.gov.it/giustizia.csv",periodo_riferimento:"2025"};expect(()=>parseOfficialFeed(JSON.stringify([r]),"application/json",base)).toThrow();});
 it("rejects pronto soccorso comparisons outside a single structure",()=>{const r={entity_key:"PS|Piemonte",target_table:"indicatori",payload:{categoria:"pronto_soccorso",territorio_tipo:"regione",indicatore:"accessi"},affidabilita:"ufficiale",fonte_url:"https://agenas.gov.it/ps.csv",periodo_riferimento:"2025"};expect(()=>parseOfficialFeed(JSON.stringify([r]),"application/json",base)).toThrow();});
});
