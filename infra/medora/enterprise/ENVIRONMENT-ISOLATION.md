# WorkPilot AI — separazione degli ambienti

**Stato: due progetti Supabase distinti esistono; la separazione completa dei runtime e dei segreti deve ancora essere verificata.**

## Ambienti obbligatori

| Ambiente | Uso consentito | Dati | Provider AI |
|---|---|---|---|
| Local development | sviluppo | sintetici | mock/stub |
| CI | test automatici | fixture sintetiche | mock; nessuna chiamata esterna |
| Staging | collaudo funzionale e sicurezza | sintetici o anonimizzati con autorizzazione | tenant/provider di test separato |
| Production private practices | solo clienti contrattualizzati e casi d'uso approvati | secondo DPA e istruzioni | configurazione provider approvata |
| Public healthcare / PA | non abilitato | nessun dato reale finché i gate PA non sono chiusi | provider e infrastruttura approvati per il servizio |

## Separazione minima

1. Progetti Supabase distinti per staging e produzione; non riutilizzare database, storage, chiavi o utenti di test.
2. Segreti distinti per ambiente: URL, anon/publishable key, service role key, AI key, scanner token, encryption key, OAuth secrets e webhook secrets.
3. Il service role key non deve mai essere disponibile al browser, a CI come variabile generale o a strumenti di log.
4. Cloudflare Worker/runtime e variabili devono essere distinti per ambiente; deploy di staging non deve aggiornare il traffico production.
5. Bucket, chiavi di cifratura, backup, log e retention devono essere distinti; non copiare backup production in staging.
6. CI usa solo fixture sintetiche, nessun secret di produzione e nessun provider AI esterno.
7. Migrazioni database versionate, approvate e applicate prima in staging; produzione solo dopo test e approvazione.
8. Ogni build deve identificare l'ambiente in modo server-side; rifiutare configurazioni miste (es. URL staging con secret production).
9. Vietato inserire dati reali di pazienti in issue, log, analytics, crash reports, screenshot o test.
10. Il ripristino deve avvenire in un ambiente isolato e con verifica che il target sia vuoto; il runbook esistente resta obbligatorio.

## Controlli di rilascio

- inventario firmato delle risorse e dei titolari per ogni ambiente;
- confronto automatico dei project ref e degli hostname attesi;
- scansione secret e dependency;
- deploy protetto da environment approval;
- test di smoke su staging;
- approvazione manuale del responsabile prima del deploy production;
- rollback provato e registrato.

## Stato noto nel repository

Sono stati verificati due progetti Supabase distinti in `eu-west-1`: `eivmktaoxyynjhhwmeri` e `cetoufgylarhsvjbmbxb`. Non è stato possibile associare in modo attendibile i due ref agli ambienti runtime main e staging: non attribuire arbitrariamente un progetto alla produzione. Questo non prova che ogni secret, runtime Cloudflare, AI provider, storage, log, backup e credenziale OAuth sia separato. Il controllo dell'account e dei deploy effettivi resta necessario.

## Gate

Finché non esiste un inventario verificato di runtime, secrets, storage, AI provider, backup e log per ciascun ambiente, il prodotto non deve essere dichiarato isolato end-to-end. Nessun dato sanitario reale in sviluppo, CI o staging.


## Verifica dei progetti Supabase — 18 dicembre 2026

L'account collegato espone due progetti attivi in regione `eu-west-1`:
- `eivmktaoxyynjhhwmeri` — `samuelzezza2025@libero.it's Project`
- `cetoufgylarhsvjbmbxb` — `samuelzezza2025@libero.it`

Entrambi presentano lo schema `medora` e, al controllo, zero organizzazioni, membership e record CRM. Le migrazioni enterprise `0061`–`0069` sono state applicate a entrambi e verificate: colonna `organizations.sector_id`, trigger di confine settore, RPC e policy RLS aggiornate presenti. La corrispondenza tra i due ref e gli ambienti runtime `main/staging` non è leggibile dalle credenziali disponibili: non attribuire arbitrariamente un ref a produzione o staging. Entrambi i progetti hanno ora lo stesso schema; il mapping runtime va verificato nell'ambiente di deploy prima della pubblicazione.


### Verifica advisor dopo 0069

La migrazione `0069_membership_units_rls_subject_initplan.sql` aggiorna la policy `membership_units_member_read` e rimuove l'avviso RLS init-plan in entrambi i progetti. Il controllo Supabase non segnala problemi critici in nessuno dei due. Rimane un solo warning sul progetto `eivmktaoxyynjhhwmeri`: estensione `pg_net` installata nello schema public. Non è stata spostata perché le funzioni `net.http_*` potrebbero essere usate da job esistenti; serve un audit separato prima di modificarla.


### Verifiche aggiuntive 18 dicembre 2026

- In entrambi i progetti, 11 tabelle critiche hanno RLS attivo e `FORCE ROW LEVEL SECURITY`.
- Il ruolo `anon` non dispone di `USAGE` sullo schema `medora`; il ruolo `authenticated` non ha grant diretti su tabelle dello schema `medora`. Le API applicative usano il backend autorizzato.
- I tre bucket Storage sono privati; `storage.objects` ha RLS attivo e nessuna policy di accesso diretto.
- Test transazionale tra due identità: il secondo account non vede lo spazio creato dal primo; rollback verificato e database ancora senza organizzazioni/membership.
- La CI, i test PostgreSQL e CodeQL sono verdi sul commit `d363189ed082cc54be023dfea0df3b3c248d4406`. Queste prove non identificano il mapping runtime main/staging e non sostituiscono il collaudo di deploy.
