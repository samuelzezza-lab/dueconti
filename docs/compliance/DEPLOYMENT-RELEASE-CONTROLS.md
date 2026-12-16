# Medora — controlli di rilascio Cloudflare

## Percorso di rilascio

1. Un push su `main` avvia `Portale Italia CI`.
2. La CI esegue installazione dipendenze, controllo runtime, sintassi service worker, TypeScript, test, Next build e build OpenNext.
3. Solo dopo un esito CI positivo il workflow `Deploy Medora to Cloudflare` prova a distribuire lo stesso commit sul Worker `fudget`.
4. Il deploy usa `npm run deploy`, che ricostruisce l'artefatto OpenNext e invoca il deploy Cloudflare.
5. Il workflow è anche avviabile manualmente per recuperare un rilascio.

## Secrets richiesti

Configurare in GitHub → Settings → Secrets and variables → Actions:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Il token deve avere i permessi minimi necessari a distribuire Workers nell'account corretto. Non inserirlo mai nel repository, nei file `.env`, nelle issue o in chat. Il workflow controlla solo se i valori sono presenti e non li stampa.

Se mancano i secrets, il job di deploy viene saltato con un avviso: la CI verde significa che il codice è compilabile, non che sia stato pubblicato.

## Cloudflare Workers Builds

Il progetto ha anche una configurazione Cloudflare Workers Builds collegata a GitHub. Se resta attiva insieme al deploy GitHub, due pipeline possono tentare di pubblicare lo stesso commit. Va scelta una sola pipeline di produzione come autorità. La configurazione dell'integrazione Cloudflare richiede accesso alla dashboard dell'account e non può essere modificata dal repository.

Gli stati Cloudflare **Skipped** non sono un errore di compilazione: indicano che quella build non è stata eseguita. Per diagnosticare il motivo specifico serve il dettaglio della build nella dashboard Cloudflare.

## Criterio di completamento

Un rilascio è considerato completato solo quando:
- CI verde sul commit esatto;
- workflow Deploy completato con successo sullo stesso SHA;
- Worker aggiornato;
- smoke test HTTP sul dominio di produzione e controllo della home Medora completati.

Il successo del comando di deploy, da solo, non certifica la corretta configurazione DNS, il dominio personalizzato o il funzionamento di tutte le pagine.


## Stato delle credenziali di produzione

L'ultimo controllo dei log GitHub Actions ha mostrato che entrambi i secrets Cloudflare erano assenti: `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`. Il workflow ora deve fallire esplicitamente in questo caso, invece di apparire verde con il job deploy saltato. Aggiungere i due valori in GitHub → Settings → Secrets and variables → Actions. Non inviarli in chat e non committarli. Dopo averli configurati, rilanciare il workflow e verificare lo smoke test sul dominio.

## Gitleaks — eccezioni storiche

La scansione del 16 dicembre 2026 ha individuato 20 corrispondenze storiche. La revisione del codice ha classificato le corrispondenze come identificatori localStorage/cache, chiavi pubbliche Supabase anon/publishable o identificatori del catalogo fonti; nessuna corrispondenza è stata identificata come service-role key o secret server-side. Le eccezioni sono elencate in `.gitleaks.toml`, ognuna vincolata a uno specifico commit immutabile e percorso. Ogni nuova modifica e ogni nuovo percorso restano soggetti alla scansione completa. Il file `.env.production` tracciato è stato rimosso; `.env.example` ora contiene solo segnaposto.
