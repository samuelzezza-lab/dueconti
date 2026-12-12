# ClinicPulse — demo medica

Questa cartella contiene i file pronti per configurare la demo del solo settore medico-sanitario.

## File
- `retell-system-prompt.md`: prompt da incollare in Retell AI.
- `retell-functions.json`: schemi delle due Custom Functions Retell.
- `clinic-config.json`: configurazione demo del Centro Medico San Marco e listino dimostrativo.
- `make-scenarios.md`: costruzione dei due scenari Make e collegamento a Calendar, Sheets e Gmail.
- `google-sheets-template.csv`: intestazioni e righe di esempio per il foglio degli slot.

## Stato
Sono file di configurazione e istruzioni, non un'integrazione già collegata. Gli URL dei webhook Make e gli account Google/Retell devono essere creati e autorizzati nei rispettivi servizi. Non inserire chiavi API, password o dati di pazienti in questo repository.

## Modalità demo
Usare esclusivamente dati fittizi. I prezzi e le prestazioni del listino sono segnaposto dimostrativi, non tariffe reali. Le istruzioni cliniche/preparazioni non vengono inventate: in assenza di istruzioni approvate, l'assistente rinvia alla segreteria.
