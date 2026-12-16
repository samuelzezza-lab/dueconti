# Sanità360 — workspace AI amministrativo

## Funzioni collegate

Le schermate Documenti AI, Controllo pratiche e Traduttore sanitario inviano il testo inserito dall'operatore a `POST /api/medora/ai`.

Attività supportate dal gateway privato:
- `administrative_document_summary`: riepilogo amministrativo;
- `administrative_document_extraction`: estrazione di informazioni esplicite;
- `administrative_document_comparison`: confronto di testi separati dall'operatore;
- `administrative_document_draft`: bozza amministrativa con segnaposto per dati mancanti;
- `practice_completeness_check`: rilievo di campi mancanti e incoerenze esplicite;
- `patient_communication_translation`: traduzione nella lingua scelta.

Ogni richiesta richiede sessione Supabase verificata, appartenenza attiva allo studio e permesso server-side. Il browser non può scegliere il modello né il provider. Le risposte richiedono sempre revisione umana e non possono essere usate per diagnosi, triage, terapia o decisioni cliniche.

## Configurazione provider

Il deployment deve fornire tutti questi valori tramite secret/variabili server-side del Worker:
- `MEDORA_AI_MODE=private`
- `MEDORA_AI_BASE_URL`: URL HTTPS dell'endpoint OpenAI-compatible privato;
- `MEDORA_AI_ALLOWED_HOSTS`: hostname esatto dell'endpoint, senza wildcard;
- `MEDORA_AI_MODEL`: modello autorizzato;
- `MEDORA_AI_API_KEY`: credenziale server-side;
- `MEDORA_AI_TIMEOUT_MS`: intero tra 1000 e 60000 (default 25000).

Se una variabile manca o l'host non è allowlisted, il gateway fallisce chiuso con `ai_not_configured`. Non inserire chiavi nel browser, nel repository o nelle richieste client.

## Limiti attuali non negoziabili

- Il testo incollato è elaborato solo se il provider privato è configurato.
- I file selezionati nella UI non sono ancora caricati né estratti: non è implementato un flusso completo di antivirus, quarantena, OCR/estrazione, indicizzazione e cancellazione.
- L'endpoint di upload documenti resta disabilitato finché non è disponibile una scansione malware reale e verificabile.
- Il QR resta bloccato finché documento e versione tradotta non risultano controllati e approvati.
- Non usare dati sanitari o personali reali prima di verificare ruoli privacy, DPA, DPIA ove necessaria, misure di sicurezza, retention, backup/restore e gestione incidenti con i soggetti competenti.

## Criteri di accettazione

1. Richieste senza login, membership attiva o permesso corretto vengono rifiutate.
2. Richieste dirette a un altro tenant non raggiungono il provider.
3. Il provider è chiamato solo su HTTPS e hostname esplicitamente allowlisted.
4. Input e output hanno limiti di dimensione; timeout e risposte provider errate non espongono dettagli interni.
5. Le risposte mostrano chiaramente che la revisione umana è obbligatoria.
6. Nessun caricamento, scansione, OCR o QR viene dichiarato attivo senza test end-to-end.
