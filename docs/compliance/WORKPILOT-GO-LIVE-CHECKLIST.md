# WorkPilot AI — checklist go-live per singolo ente

**Stato predefinito: NO-GO per dati sanitari reali.** La checklist deve essere compilata e approvata per ogni organizzazione, ambiente e finalità d'uso.

## Identità e accesso

- [ ] Ente e responsabili identificati.
- [ ] Membership e ruoli approvati dall'ente.
- [ ] Reparti e assegnazioni verificate.
- [ ] Enrollment MFA completato per tutti gli operatori.
- [ ] Sessione aal2 verificata sui percorsi sensibili.
- [ ] SSO configurato e collaudato se richiesto.
- [ ] Revoca account, sessioni e deprovisioning testati.

## Dati e sicurezza

- [ ] Data-flow map approvata.
- [ ] DPA e istruzioni del titolare firmati.
- [ ] DPIA completata dal titolare quando richiesta.
- [ ] Sub-responsabili e localizzazione verificati.
- [ ] Storage privato e policy reali verificate.
- [ ] Antivirus, OCR e AI approvati per il caso d'uso.
- [ ] Retention, cancellazione e backup approvati.
- [ ] Audit, alert ed esportazione collaudati.
- [ ] Test cross-tenant e cross-reparto superati.
- [ ] Penetration test indipendente e remediation conclusa.
- [ ] Restore test e piano incidenti approvati.

## Regolatorio e procurement

- [ ] Destinazione d'uso di ogni funzione definita.
- [ ] Valutazione MDR/IVDR e AI Act completata dove applicabile.
- [ ] Classificazione cloud dell'ente verificata.
- [ ] Qualificazione ACN del servizio verificata ove richiesta.
- [ ] Procurement, capitolato, SLA/SLI e assicurazioni approvati.
- [ ] Integrazioni con sistemi sanitari autorizzate e collaudate.

## QR e comunicazione paziente

- [ ] Funzione QR abilitata solo dopo verifica indipendente.
- [ ] Informativa del titolare approvata.
- [ ] Destinatario e consenso testati.
- [ ] Revoca e scadenza testate.
- [ ] Contenuti tradotti approvati dal professionista.
- [ ] Test di sicurezza end-to-end completati.

## Decisione

- [ ] Referente IT dell'ente approva.
- [ ] DPO/responsabile privacy approva per gli aspetti di competenza.
- [ ] Responsabile sicurezza approva.
- [ ] Responsabile sanitario approva la destinazione d'uso.
- [ ] Procurement/ufficio legale approva il contratto.
- [ ] Piano di rollback e contatti di emergenza confermati.

**Esito:** GO solo quando tutti i punti applicabili sono documentati, firmati e archiviati. Un test verde, una demo o una variabile di ambiente non sostituiscono le approvazioni dell'ente.
