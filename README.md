# Nei Tempi

Landing page e calcolatore orientativo per aiutare i cittadini a verificare i tempi di attesa delle prestazioni ambulatoriali SSN e preparare una richiesta di verifica del percorso di tutela.

## Avvertenze
Il calcolo è indicativo e non certifica un diritto. I termini dipendono da primo accesso, data della richiesta al CUP, classe, prestazione e regole regionali/aziendali. Non raccogliamo né inviamo dati: la bozza viene generata localmente nel browser.

## Sviluppo
`npm install && npm run dev`

## Cloudflare
Next.js tramite OpenNext per Cloudflare Workers. Il nome Worker esistente è mantenuto temporaneamente; prima di pubblicare va verificato che il Worker fudget non serva già un altro prodotto.
