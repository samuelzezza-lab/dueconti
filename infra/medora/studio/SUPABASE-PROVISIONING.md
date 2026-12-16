# Sanità360 — configurazione Supabase

I due progetti Supabase collegati all'organizzazione samuelzezza2025@libero.it sono già stati predisposti:

- eivmktaoxyynjhhwmeri
- cetoufgylarhsvjbmbxb

Entrambi hanno lo schema medora con le sette tabelle iniziali, i ruoli tecnici e le policy RLS. Le tabelle dei vecchi moduli sono state spostate in legacy_archive_20261216 e non sono esposte all'API pubblica. Il bucket sanita360-private-documents è stato creato privato in entrambi.

## Credenziali

Le route server-side leggono queste variabili, che devono essere configurate come secrets del deploy:

- MEDORA_SUPABASE_URL
- MEDORA_SUPABASE_ANON_KEY
- MEDORA_SUPABASE_SERVICE_ROLE_KEY

Non inviare chiavi o password in chat, non inserirle nel browser e non committarle nel repository. La chiave service role è esclusivamente server-side.

## Documenti

Il bucket privato accetta PDF, testo e immagini comuni, con limite di 15 MB. L'endpoint di upload rimane disattivato finché non è disponibile una scansione malware isolata e non sono verificati controlli, retention e cancellazione. Non caricare dati sanitari reali.

## Cosa manca prima dell'attivazione

1. Configurare secrets in GitHub/Cloudflare senza esporli.
2. Verificare che il backend punti all'ambiente corretto.
3. Implementare e collaudare autenticazione, inviti e membership.
4. Implementare scansione malware e recupero sicuro dei documenti.
5. Collegare un runtime AI privato e verificare modello, licenza, hosting e trattamento dati.
6. Completare test di isolamento tenant, QR, agenda, backup e ripristino.
7. Per ASL: valutare separatamente requisiti ACN, contratti, procurement, sicurezza e infrastruttura. La configurazione attuale non è una qualifica o approvazione per la sanità pubblica.

Non inserire dati reali di pazienti finché questi controlli non sono completati.
