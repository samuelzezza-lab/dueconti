# Sanità360 — checklist legale di attivazione cliente

**Uso interno B2B. Da completare prima di attivare moduli con dati personali, soprattutto sanitari.**

## 1. Identità e ruolo del cliente

- [ ] Ragione sociale/nome professionista, forma giuridica, sede, CF/P.IVA.
- [ ] Rappresentante e poteri di firma verificati.
- [ ] Referente operativo e contatto per incidenti.
- [ ] DPO/RPD indicato solo se nominato; contatto verificato.
- [ ] Identificato chi determina finalità e mezzi per ciascun trattamento.
- [ ] Verificato se il cliente è soggetto pubblico, struttura privata, studio professionale o altro.

## 2. Perimetro del servizio

- [ ] Moduli effettivamente attivati e ambiente identificato.
- [ ] Destinazione d'uso e utenti autorizzati descritti.
- [ ] Nessuna funzione non disponibile presentata come inclusa.
- [ ] Nessuna finalità diagnostica/terapeutica automatica autorizzata.
- [ ] QR paziente disattivato finché verifica destinatario e approvazioni non sono completate.
- [ ] AI sanitaria disattivata finché gate e provider non sono approvati.

## 3. Dati, interessati e finalità

Per ogni funzione documentare:
- [ ] categorie di interessati (adulti, minori, rappresentanti, professionisti);
- [ ] categorie di dati comuni e particolari;
- [ ] origine dei dati e modalità di raccolta;
- [ ] finalità specifica;
- [ ] necessità e minimizzazione;
- [ ] base art. 6 e condizione art. 9 decise dal titolare;
- [ ] eventuali dati di minori o persone incapaci e relative procedure;
- [ ] eventuali dati genetici/biometrici o categorie ulteriori: vietare finché non valutati.

## 4. Documentazione e basi legali

- [ ] Informativa pazienti personalizzata e approvata dal titolare.
- [ ] DPA art. 28 firmato prima del trattamento.
- [ ] Istruzioni documentate e allegati DPA completi.
- [ ] Registro trattamenti del titolare aggiornato.
- [ ] Screening DPIA svolto; DPIA approvata se necessaria/indicata.
- [ ] Parere DPO/consulente acquisito quando applicabile.
- [ ] Retention per ciascuna categoria approvata.
- [ ] Procedura diritti interessati comunicata.
- [ ] Procedura incidenti e contatti di escalation testati.
- [ ] Sub-responsabili e trasferimenti autorizzati.

## 5. Sicurezza e organizzazione

- [ ] Account nominativi, ruoli e privilegi minimi.
- [ ] MFA per amministratori e accessi privilegiati verificata.
- [ ] Utenti autorizzati e procedura di revoca.
- [ ] Accessi supporto eccezionali regolati.
- [ ] Formazione e AI literacy documentate.
- [ ] Backup/restore, RPO/RTO e continuità concordati.
- [ ] Export e uscita testati.
- [ ] Penetration test e remediation valutati in base al rischio e al capitolato.
- [ ] Eventuali policy regionali/aziendali e vincoli di procurement verificati.

## 6. Provider e trasferimenti

- [ ] Ogni fornitore effettivo è nel registro.
- [ ] DPA e subprocessor list acquisiti.
- [ ] Localizzazione di contenuti, metadati, log, backup e supporto documentata.
- [ ] Trasferimenti extra SEE valutati e coperti.
- [ ] Retention e cancellazione provider documentate.
- [ ] Provider AI: opt-out training e ZDR verificati separatamente nel tenant, se applicabili.
- [ ] Nessun fallback automatico verso provider non autorizzato.

## 7. Decisione di attivazione

| Modulo | Stato | Approvatore | Data/evidenza |
|---|---|---|---|
| Account e funzioni amministrative | [da decidere] | [cliente/fornitore] | |
| Agenda | [da decidere] | [cliente/fornitore] | |
| Documenti/OCR | [da decidere] | [cliente/fornitore] | |
| AI e traduzione | BLOCCATO fino a gate provider/DPIA | [titolare] | |
| QR paziente | BLOCCATO fino a verifica destinatario e DPIA | [titolare] | |

La decisione è specifica per cliente, funzione, versione e ambiente. Una firma non può autorizzare funzioni che non sono state tecnicamente abilitate o che non hanno superato i gate.

## 8. Approvazioni

- Titolare cliente: [nome/qualifica/data/firma]
- Responsabile Sanità360: [nome/qualifica/data/firma]
- DPO/consulente (parere, se richiesto): [nome/data/evidenza]
- Versione servizio: [commit/release]
- Prossima revisione: [data]
