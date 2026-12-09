import {describe,it,expect} from "vitest";
import {distanzaHaversineKm,ordinaStrutture} from "./haversine";
describe("Haversine",()=>{
 it("calcola una distanza plausibile Torino-Milano",()=>{const d=distanzaHaversineKm({lat:45.0703,lng:7.6869},{lat:45.4642,lng:9.19});expect(d).not.toBeNull();expect(d!).toBeGreaterThan(125);expect(d!).toBeLessThan(130);});
 it("non inventa distanze se mancano coordinate",()=>expect(distanzaHaversineKm({lat:null,lng:null},{lat:45,lng:9})).toBeNull());
 it("ordina per prezzo senza promuovere sponsor",()=>{const rows=[{id:"s",lat:45,lng:9,prezzo:100,sponsor:true},{id:"n",lat:45.1,lng:9,prezzo:70,sponsor:false}];expect(ordinaStrutture(rows,{lat:45,lng:9},"prezzo").map(x=>x.id)).toEqual(["n","s"]);});
});
