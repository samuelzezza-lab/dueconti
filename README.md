# Fuorisede

Piattaforma per studenti e giovani fuorisede: università, spesa, cucina e gestione della casa in un unico spazio.

La homepage è una preview interattiva. I dati di prezzi, orari, coinquilini e budget sono dimostrativi. L'integrazione con il catalogo SMLQUIZ e con le funzionalità PrezzoSpesa non è ancora collegata: sarà realizzata tramite API documentate e verificata prima della pubblicazione commerciale.

## Avvio locale
Richiede Node.js 22.

- npm install
- npm run dev
- npm run typecheck
- npm test
- npm run build
- npm run cf:build
- npm run preview

## Hosting
Il nome del Cloudflare Worker rimane `fudget`. Il dominio attuale è temporaneo e potrà essere cambiato separatamente quando il brand e il dominio definitivo saranno scelti.

## Prima del lancio
Autenticazione, database, profili, permessi coinquilini, integrazione SMLQUIZ, integrazione PrezzoSpesa, feed prezzi verificati, privacy/GDPR, backup, osservabilità e test di sicurezza.
