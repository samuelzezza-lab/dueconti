# Prenotazioni: stato tecnico e limiti di attivazione

## Componenti presenti
- `booking_connector_registry`: registro allowlist dei connettori, disabilitati per default e attivabili solo dopo verifica/approvazione; ogni connettore definisce `allowed_fields` e `required_fields`, così il CF non viene chiesto se non è indispensabile.
- `consent_logs`: registro append-only del mandato e del consenso esplicito quando richiesto. Gli hash sono pseudonimi, non anonimizzazione.
- `booking_jobs`: payload personale cifrato AES-256, scadenza massima di 30 minuti.
- PGMQ `booking_jobs`: contiene esclusivamente `job_id`, mai nome, email, telefono o codice fiscale.
- Vault: chiave AES-256 e segreto worker generati e conservati in Supabase Vault.
- `portale-booking-intake`: Edge Function JWT-protected; verifica sessione, connettore attivo/approvato, mandato e consenso sanitario quando applicabile.
- `portale-booking-receipt`: Edge Function JWT-protected per stato e consegna one-time della ricevuta; alla consegna elimina il job e lascia il solo log del consenso.
- `portale-booking-worker`: Edge Function protetta da segreto Vault; esegue un batch fino a 25 job per esecuzione, cancella il payload quando il job fallisce e non tenta automazioni browser generiche.
- Cron: worker e cleanup ogni minuto; cleanup cancella payload/job scaduti e messaggi vecchi.
- Il sito non raccoglie dati personali o checkbox di mandato finché non c'è un connettore approvato.

## Stato connettori al 15/12/2026
Nessun connettore è approvato/attivo. Poste, banche, Comuni, servizi locali e sanità restano in modalità guida verso canali ufficiali. Il worker fallisce in modo chiuso un eventuale job se non trova un adapter dedicato implementato.

## Cosa serve prima di attivare un connettore
1. Autorizzazione/contratto o API ufficiale del singolo ente e verifica delle condizioni d'uso.
2. Adapter dedicato con allowlist dominio, validazione dei campi minimi, idempotenza, timeout, rate limit e test di integrazione.
3. Valutazione privacy: titolare/responsabili, base giuridica Art. 6, condizione Art. 9 per dati sanitari, informativa, tempi di conservazione, eventuale DPIA e accordi con i fornitori.
4. Test end-to-end con ambiente di prova, compresa consegna e consumo one-time della ricevuta.
5. Solo allora abilitare la riga del connettore nel registry e mostrare il mandato dinamico.

## Limiti attuali
- Gli stati `QUEUED`, `SEARCHING_SLOT`, `WAITING_USER_OTP`, `CONFIRMED`, `FAILED` sono previsti nel database; il percorso OTP dipende dall'adapter e dalla UI specifica.\n- Il trasporto one-time della ricevuta è implementato; il QR/codice reale dipende dal connettore che lo riceverà dal portale esterno.
- Non sono implementati adapter Poste, bancari, comunali o sanitari.
- L'intake richiede una sessione Supabase Auth; il widget chat non ha ancora un flusso di autenticazione/prenotazione integrato.
- Nessuna prenotazione è stata eseguita o simulata.
