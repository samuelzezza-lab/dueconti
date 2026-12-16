import { z } from "zod";
export const targetTableSchema=z.enum(["prestazioni","tempi_attesa","tariffe_ssn","prezzi_privati","indicatori","strutture","diritti","conti_bancari"]);
export const reliabilitySchema=z.enum(["ufficiale","stimata","segnalata_utenti"]);
export const observationSchema=z.object({
 entity_key:z.string().trim().min(1).max(300),
 target_table:targetTableSchema,
 payload:z.record(z.string(),z.unknown()),
 affidabilita:reliabilitySchema,
 fonte_url:z.string().url().refine(v=>v.startsWith("https://")),
 periodo_riferimento:z.string().trim().min(1).max(120),
 checksum:z.string().regex(/^[a-f0-9]{64}$/i).optional()
}).strict();
export const feedSchema=z.array(observationSchema).min(1).max(10000);
export type Observation=z.infer<typeof observationSchema>;
export type TargetTable=z.infer<typeof targetTableSchema>;
export type WatcherKey="agenas"|"regioni"|"ministero_salute"|"sanita_privata"|"alpi"|"inps"|"istat"|"giustizia"|"bancaditalia"|"albi_on_demand"|"tariffari_documenti";
export interface WatcherDefinition {key:WatcherKey;label:string;allowedHosts:string[];allowedTargets:TargetTable[];envUrl:string;envSourceId:string;onDemandOnly?:boolean;}
export interface WatcherResult {watcher:WatcherKey;status:"updated"|"unchanged"|"skipped"|"failed";records:number;changes:number;message:string}
