# Sanità360 — verifica CI del 19 dicembre 2026

Commit verificato: `32eb1945304d0c9f01f342c1c9a57b9ceed588b4`.

## Esiti automatici

| Controllo | Run | Esito |
|---|---:|---|
| Sanità360 CI | 50413182267 | SUCCESS |
| TypeScript typecheck | incluso nella CI | SUCCESS |
| Test applicativi | incluso nella CI | 700/700 test, 208/208 suite |
| Build Next.js | incluso nella CI | SUCCESS |
| Smoke test applicazione e API protette | incluso nella CI | SUCCESS |
| Build OpenNext per Cloudflare Workers | incluso nella CI | SUCCESS |
| Container scanner antivirus | incluso nella CI | SUCCESS |
| Container trascrizione vocale | incluso nella CI | SUCCESS |
| PostgreSQL Migration Tests | 50413182227 | SUCCESS |
| CodeQL Security Analysis | 50413182202 | SUCCESS |

L'artefatto `sanita360-vitest-results` del run CI riporta 700 test superati, zero falliti e zero pending.

## Limiti della verifica

Questi risultati dimostrano che i controlli automatici sopra elencati sono passati sul commit indicato. Non dimostrano l'avvenuto deploy sul dominio, la corretta configurazione dei segreti Cloudflare, l'accettazione dei DPA, la residenza di tutti i dati, né l'idoneità all'uso con dati sanitari reali.

Il gate AI resta fail-closed in assenza delle approvazioni account-specific richieste. Il rilascio QR paziente resta disabilitato. Non autorizzare dati sanitari reali o uso clinico sulla sola base della CI.

## Passo successivo

Il deploy Cloudflare viene richiesto separatamente e deve superare il proprio workflow: credenziali, typecheck, test, build, smoke test locale e smoke test HTTPS sul dominio configurato. Un deploy non è considerato riuscito finché il workflow non termina con SUCCESS.


## Aggiornamento pipeline — commit successivo

Il commit successivo `c22c95c89d6755580291939aff798782d10132d3` contiene l'aggiornamento della checklist go-live. I nuovi run CI, PostgreSQL e CodeQL sono stati avviati e vanno verificati sullo SHA esatto; i risultati del commit precedente non sono trasferibili automaticamente.

Il run Cloudflare Deploy `50413489610` sul commit `c22c95c8` è **failure prima dell'installazione e del deploy**: manca il GitHub secret `CLOUDFLARE_API_TOKEN`. Anche `CLOUDFLARE_ACCOUNT_ID` e `SANITA360_PRODUCTION_URL` risultano vuoti nel job. Nessun deploy o smoke test HTTPS è stato eseguito. Configurare i due secret e la variable HTTPS direttamente in GitHub Actions, quindi rilanciare il workflow.
