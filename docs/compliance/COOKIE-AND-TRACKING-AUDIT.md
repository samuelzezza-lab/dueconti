# WorkPilot AI — audit cookie, SDK e tecnologie di tracciamento

**Stato: audit non eseguito; nessuna affermazione sulla presenza/assenza di cookie non tecnici è autorizzata.**

## Perimetro da inventariare

- Cookie HTTP e attributi (Secure, HttpOnly, SameSite, scadenza, dominio, path).
- localStorage, sessionStorage, IndexedDB e service worker.
- SDK, pixel, analytics, session replay, error monitoring e tag manager.
- richieste di rete verso domini terzi prima e dopo login.
- cookie impostati da autenticazione, pagamenti, calendario, CDN e provider.
- tecnologie usate nell'app pubblica, area professionisti e pagine paziente.

## Metodo di verifica

1. Testare browser pulito, senza login, e annotare cookie/storage prima e dopo il caricamento.
2. Ripetere dopo login, logout, uso di ogni modulo e integrazione.
3. Registrare nome, dominio, scopo, durata, categoria, fornitore e momento di attivazione.
4. Verificare che tecnologie non strettamente necessarie non partano prima del consenso, quando richiesto.
5. Verificare revoca del consenso, granularità, rifiuto facile quanto accettazione, prova del consenso e durata.
6. Verificare che i cookie di autenticazione e sicurezza siano limitati alla finalità tecnica e configurati correttamente.
7. Verificare le linee guida del Garante e la normativa italiana applicabile (art. 122 Codice Privacy e provvedimenti pertinenti).

## Registro

| Nome | Dominio | Fornitore | Scopo | Durata | Categoria | Consenso richiesto? | Evidenza |
|---|---|---|---|---|---|---|---|
| [da rilevare] | | | | | | | |

## Esito e rilascio

- [ ] Inventario completo di tutte le pagine e ambienti.
- [ ] Nessun tracker non necessario prima del consenso, se richiesto.
- [ ] Banner e preferenze conformi, se necessari.
- [ ] Link policy e gestione revoca verificati.
- [ ] Log delle preferenze e prova consenso verificati.
- [ ] Informativa e cookie policy coerenti con l'implementazione.

Fino all'audit non pubblicare la frase “utilizziamo esclusivamente cookie tecnici” e non inventare una cookie policy basata su supposizioni.
