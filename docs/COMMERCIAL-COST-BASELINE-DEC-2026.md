# Sanità360 / WorkPilot — costo operativo e listino pilota
**Aggiornato:** 18 dicembre 2026  
**Stato:** stima di pianificazione, non preventivo e non listino definitivo.

## 1. Decisione economica
Per partire senza bruciare budget, mantenere un solo ambiente di produzione sempre attivo e usare lo staging soltanto quando serve. Non acquistare un server AI dedicato: il gateway attuale è predisposto per chiamare Mistral EU a consumo. Non vendere AI illimitata e non attivare overage automatico.

## 2. Costi infrastrutturali pubblici di riferimento

| Voce | Costo pubblico di riferimento | Nota |
|---|---:|---|
| Supabase Pro — primo progetto | da $25/mese | Include compute credit, database, backup giornaliero e quote incluse. Il piano Free è $0 ma può mettere in pausa i progetti dopo una settimana di inattività. |
| Supabase — progetto aggiuntivo | da $10/mese | Dipende dal compute scelto; da verificare nella fattura/organizzazione effettiva. |
| Cloudflare Workers Paid | minimo $5/mese per account | Il piano Free resta $0 ma ha limiti più bassi. Il piano Paid include quote e non addebita egress/banda Workers. |
| Cloudflare R2 Standard | $0,015/GB-mese fino al 31/12/2026 per account già idonei; $0,0185/GB-mese per nuove sottoscrizioni dal 1/1/2027 | Operazioni Class A/B a consumo; egress Internet gratuito. |
| Dominio, email transazionali, monitoraggio | da verificare | Dipende dai servizi e dai piani già posseduti. Non conteggiati qui. |

**Scenario minimo di produzione da pianificare:** circa **$30/mese** per un progetto Supabase Pro + Workers Paid.  
**Scenario con staging Supabase a pagamento:** circa **$40/mese** se il secondo progetto costa da $10/mese.  
Questi importi non attestano il piano attualmente sottoscritto dall'account: controllare le fatture prima di qualsiasi acquisto. Il Free può servire per sviluppo, ma non è una base affidabile per un servizio sanitario commerciale sempre disponibile.

## 3. Costo AI e OCR

Il codice usa Mistral Small 4 sull'endpoint EU. Listino pubblico consultato: $0,15 per milione di token input e $0,60 per milione output; l'inferenza regionale UE costa +10%. Per i calcoli usare quindi $0,165/M input e $0,66/M output.

Esempio medio solo illustrativo:
- 4.000 token input + 1.000 token output: circa **$0,00132**.
- 1.000 richieste di questa dimensione: circa **$1,32**.
- 10.000 richieste: circa **$13,20**.
- 100.000 richieste: circa **$132**.

L'OCR è separato: il listino Mistral OCR 4.1 pubblicato indica $4 ogni 1.000 pagine standard e $5 ogni 1.000 pagine annotate. Un documento multipagina può quindi costare più della semplice chat. Verificare sempre il modello OCR effettivamente utilizzato prima di abilitarlo.

Cloudflare R2 ha egress Internet gratuito, ma storage e operazioni sono a consumo. Database, backup, egress Supabase, supporto e traffico possono aggiungere costi.

## 4. Listino pilota da testare (IVA esclusa)

| Piano | Prezzo test | Utenti | Budget AI interno mensile |
|---|---:|---:|---:|
| Essential | €49 | 1 | $3 |
| Professional | €89 | 1 | $8 |
| Studio | €199 | fino a 5 | $25 |
| Team | €399 | fino a 15 | $60 |
| Enterprise / PA | preventivo | concordato | budget dedicato |

I prezzi sono ipotesi da validare con 5–10 professionisti/strutture pilota e non sono benchmark di mercato certificati. Per il lancio iniziale non proporre il piano Enterprise/PA: richiede un percorso contrattuale, sicurezza, SLA e qualificazione separati.

I budget AI sono limiti di costo del provider, non un numero garantito di richieste. Il backend deve bloccare la spesa quando il budget è esaurito. Non attivare addebiti automatici per extra-consumo senza consenso esplicito.

## 5. Cosa non è incluso nella stima
- consulenza legale/privacy e revisione contratti;
- DPIA del titolare cliente e supporto professionale;
- parere MDR/AI Act sulla destinazione d'uso;
- penetration test indipendente e audit di sicurezza;
- eventuale costituzione societaria, commercialista, imposte e contributi;
- supporto clienti, formazione, assicurazione, pagamenti, IVA;
- eventuale servizio di verifica OTP/identità per il QR;
- costi di email, SMS, calendari e provider esterni non ancora scelti.

Non inventare questi importi: richiedere preventivi scritti dopo aver definito il perimetro del servizio e la forma giuridica.

## 6. Regola di prezzo e margine
Per ogni cliente misurare token reali, pagine OCR, storage, egress, richieste, ticket di assistenza e tempo di supporto. Calcolare il margine di contribuzione al netto dell'IVA e di tutti i costi variabili. Obiettivo interno iniziale: almeno 75% prima dei costi fissi e di acquisizione, da verificare sui dati reali del pilota.

Il prezzo non deve essere fissato solo in base al costo dei token: il valore venduto è il flusso di lavoro, la sicurezza, la gestione documentale, le integrazioni, l'assistenza e la responsabilità operativa.

## 7. Gate legale e commerciale
**NO-GO per dati sanitari reali, elaborazione AI sanitaria e consegna QR al paziente** finché non sono chiusi e documentati i gate del registro sanitario. Le bozze legali non sono contratti firmabili. Prima di vendere occorrono identità giuridica del fornitore, informativa, condizioni B2B, DPA art. 28, sub-responsabili, retention, basi giuridiche e approvazioni del titolare cliente.

Il primo pilota deve usare dati sintetici o non riservati. Gli studi medici privati potranno essere valutati per funzioni sanitarie reali soltanto dopo approvazione legale e tecnica specifica. Ospedali, ASL e PA restano fuori dal primo lancio.

## 8. Fonti ufficiali da ricontrollare prima del listino
- Supabase pricing: https://supabase.com/pricing
- Supabase database-only costs: https://supabase.com/kb/faqs/platform/database-only-cost
- Cloudflare Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare R2 pricing: https://developers.cloudflare.com/r2/pricing/
- Mistral inference pricing: https://docs.mistral.ai/inference/pricing
- Mistral regional inference: https://docs.mistral.ai/inference/regional-inference

**Nota:** prezzi in USD non convertiti in EUR; possono cambiare e vanno verificati sulla fattura e sul listino vigente al momento dell'acquisto.
