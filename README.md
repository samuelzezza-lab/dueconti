# SAMUEL

Samuel è una piattaforma italiana con strumenti pratici per la vita quotidiana: risparmio sulla spesa, cucina, gestione della casa e delle spese condivise, strumenti informativi e quiz universitari.

## Sezioni del sito

- **Spesa e prezzi:** ricerca di offerte e informazioni sui prezzi disponibili.
- **Città e servizi:** ricerca di comuni, località e servizi.
- **Cucina:** ricette, ingredienti e istruzioni.
- **Casa:** gestione di spese e attività condivise tra coinquilini.
- **Quiz universitari:** catalogo dedicato con 25 facoltà e 551 materie, autenticazione Samuel, prove a tempo, limiti gratuiti e storico dei tentativi. È un progetto distinto da SMLQUIZ: non modifica il suo sito né i suoi database.
- **Flashcard:** infrastruttura e ripasso per materia; la disponibilità delle schede dipende dalla verifica editoriale dei contenuti.

## Hosting

Dominio: https://prezzospesa.it  
Cloudflare Worker: `fudget`  
Repository: `samuelzezza-lab/dueconti`

## Sviluppo e verifica

Richiede Node.js 22.

- `npm install`
- `npm run dev`
- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run cf:build`

Una build verde non equivale a una pubblicazione. Ogni aggiornamento deve essere verificato anche nella distribuzione Cloudflare e sul dominio pubblico.
