#!/usr/bin/env node
import {createHash} from "node:crypto";
const url=process.argv[2];
if(!url||!url.startsWith("https://"))throw new Error("Uso: node scripts/import/checksum-documento.mjs https://.../tariffario.pdf");
const u=new URL(url);
const robots=await fetch(new URL("/robots.txt",u.origin),{redirect:"error",signal:AbortSignal.timeout(5000),headers:{"user-agent":"RadarItalia-TariffWatch/1.0"}});
if(robots.ok){let applies=false;for(const raw of (await robots.text()).split(/\r?\n/)){const line=raw.trim();if(!line||line.startsWith("#"))continue;const ix=line.indexOf(":");if(ix<0)continue;const k=line.slice(0,ix).trim().toLowerCase(),v=line.slice(ix+1).trim();if(k==="user-agent"){applies=v==="*"||v.toLowerCase()==="radaritalia-tariffwatch";continue;}if(applies&&k==="disallow"&&v&&(u.pathname===v||u.pathname.startsWith(v)))throw new Error("Percorso vietato da robots.txt.");}}
else if(robots.status!==404)throw new Error("robots.txt non verificabile: download sospeso.");
await new Promise(r=>setTimeout(r,1200));
const res=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(60000),headers:{"user-agent":"RadarItalia-TariffWatch/1.0"}});
if(!res.ok)throw new Error("HTTP "+res.status);
const bytes=new Uint8Array(await res.arrayBuffer());
if(bytes.length<100||bytes.length>30*1024*1024)throw new Error("Dimensione documento non valida (100 B–30 MB).");
if(!((res.headers.get("content-type")||"").toLowerCase().includes("pdf")||u.pathname.toLowerCase().endsWith(".pdf")))throw new Error("Il documento non risulta PDF.");
console.log(JSON.stringify({url,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex"),contentType:res.headers.get("content-type")},null,2));
