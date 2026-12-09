import {describe,it,expect} from "vitest";
import {parseOfficialFeed} from "../src/lib/watchers/feed";
import type {WatcherDefinition} from "../src/lib/watchers/types";
const base:WatcherDefinition={key:"agenas",label:"AGENAS",allowedHosts:["agenas.gov.it"],allowedTargets:["tempi_attesa"],envUrl:"URL",envSourceId:"ID"};
const good=[{entity_key:"prest-1|Piemonte|B|2026-Q3",target_table:"tempi_attesa",payload:{mediana_giorni:14,p75_giorni:20},affidabilita:"ufficiale",fonte_url:"https://agenas.gov.it/dataset.csv",periodo_riferimento:"2026-Q3"}];
describe("Radar Watchdog feed validation",()=>{
 it("accepts a normalized HTTPS official record on the connector allowlist",()=>{expect(parseOfficialFeed(JSON.stringify(good),"application/json",base)).toHaveLength(1);});
 it("rejects a record with an unapproved target table",()=>{expect(()=>parseOfficialFeed(JSON.stringify([{...good[0],target_table:"conti_bancari"}]),"application/json",base)).toThrow();});
 it("rejects source URLs outside the official allowlist",()=>{expect(()=>parseOfficialFeed(JSON.stringify([{...good[0],fonte_url:"https://example.org/data.csv"}]),"application/json",base)).toThrow();});
 it("rejects incomplete or missing values instead of coercing them to zero",()=>{expect(()=>parseOfficialFeed(JSON.stringify([{...good[0],periodo_riferimento:""}]),"application/json",base)).toThrow();});
});
