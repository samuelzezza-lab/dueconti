# Svolta

Svolta è un progetto digitale in fase di sviluppo per semplificare le attività quotidiane tra cinque ambiti: sanità, poste e spedizioni, banche e assicurazioni, pubblica amministrazione, casa e connettività.

## Sito

- Dominio previsto: https://prezzospesa.it
- Framework: Next.js
- Deploy target: Cloudflare Workers
- Worker: `fudget`
- Build Cloudflare: `npm run cf:build`
- Deploy: `npm run deploy`

## Stato del prodotto

Il sito pubblico presenta la visione e i cinque ambiti del progetto. Le automazioni non sono ancora attive: non vengono raccolte credenziali, non vengono effettuate prenotazioni e non vengono eseguite operazioni per conto degli utenti.

Il motore operativo verrà progettato in una fase successiva, con integrazioni autorizzate, permessi espliciti e verifiche per ogni operazione.

## Sviluppo locale

```bash
npm install
npm run dev
```

Verifiche:

```bash
npm run typecheck
npm test
npm run build
npm run cf:build
```
