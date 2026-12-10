# Nei Tempi

Landing page italiana e calcolatore orientativo per i tempi di attesa delle prestazioni ambulatoriali SSN. Include la generazione locale di una bozza di richiesta per l'ASL.

## Avvertenze
Il risultato è orientativo e non certifica un diritto. I termini si applicano in particolare al primo accesso; vanno verificati data della richiesta al CUP, classe, prestazione, ambito di garanzia e regole regionali/aziendali. Nessun dato inserito viene trasmesso: la bozza è generata nel browser.

## Sviluppo
`npm install && npm run dev`

## Cloudflare
Next.js tramite OpenNext per Cloudflare Workers. Il nome Worker ereditato è `fudget`: prima di pubblicare va verificato che il Worker non sia già associato a un altro prodotto.
