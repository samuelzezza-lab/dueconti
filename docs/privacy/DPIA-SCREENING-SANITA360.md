# Sanità360 — screening preliminare necessità DPIA

**Versione:** 0.1 — 19 dicembre 2026  
**Stato:** PRE-SCREENING NON APPROVATO — da completare dal titolare con DPO/consulente privacy prima di avviare trattamenti reali.

## 1. Perché esiste questo documento

L'art. 35 GDPR richiede una valutazione d'impatto (DPIA) prima del trattamento quando, considerando natura, ambito, contesto, finalità e uso di nuove tecnologie, il trattamento può presentare un rischio elevato per diritti e libertà delle persone. La DPIA è obbligatoria nei casi indicati dall'art. 35(3) e nei casi individuati dall'autorità di controllo secondo l'art. 35(4).

Questo documento è uno screening iniziale per Sanità360. Non sostituisce la DPIA completa e non è una decisione legale sulla sua obbligatorietà.

## 2. Caratteristiche del progetto da valutare

- Settore: supporto operativo a professionisti sanitari.
- Interessati: pazienti, potenzialmente persone vulnerabili, e professionisti.
- Dati potenziali: documenti sanitari, testo estratto da immagini/file, traduzioni e istruzioni approvate, dati appuntamento, log di accesso.
- Tecnologie: OCR, intelligenza artificiale per estrazione/riassunto/traduzione, archiviazione cloud, generazione e consegna di PDF al paziente tramite canale da selezionare e approvare, integrazioni calendario.
- Decisione clinica: resta al professionista; ogni output destinato al paziente richiede revisione e approvazione umana.
- Scala, numero di pazienti, frequenza, categorie di studi e durata: **non ancora definiti**.
- Fornitori, localizzazione, sub-responsabili e trasferimenti: **da verificare prima di qualsiasi uso reale**.

## 3. Criteri di rischio da esaminare

| Criterio | Possibile presenza | Verifica necessaria |
|---|---|---|
| Dati particolari ex art. 9, inclusi dati relativi alla salute | Sì, se documenti o testi contengono informazioni cliniche | Mappare campi, contenuti, finalità e basi giuridiche |
| Interessati vulnerabili, inclusi pazienti | Potenzialmente sì | Identificare categorie, minori, persone fragili e misure aggiuntive |
| Tecnologie innovative / AI | Sì, previste | Descrivere modelli, input/output, fornitori, supervisione, errori e limiti |
| Trattamento su larga scala | Non determinato | Stimare numero di interessati, volume, durata e copertura geografica |
| Incrocio di dati o integrazione tra sistemi | Potenzialmente sì, per agenda e provider esterni | Mappare collegamenti, flussi, accessi e finalità |
| Monitoraggio sistematico o profilazione | Non previsto come finalità; da verificare nel codice | Escludere analytics/profilazione non necessari e verificare log |
| Decisioni automatizzate con effetti significativi | Non previsto | Verificare che nessun output produca decisioni cliniche o amministrative automatiche |
| Accesso da parte di più organizzazioni | Potenzialmente sì, in futuro | Dimostrare isolamento tenant e autorizzazioni per studio/reparto |

Il Garante italiano include tra i trattamenti da valutare, a determinate condizioni, quelli non occasionali riguardanti soggetti vulnerabili e quelli che utilizzano tecnologie innovative, come sistemi di AI, quando ricorrono anche altri criteri di rischio. La valutazione va fatta sul trattamento concreto, non sul solo nome della tecnologia.

## 4. Esito provvisorio

**Esito prudenziale: non avviare dati sanitari reali finché il titolare non abbia completato e documentato la valutazione DPIA.**

La presenza congiunta di dati sanitari, pazienti, AI e tecnologie cloud rende necessario un esame formale e documentato. Non è corretto dichiarare automaticamente che la DPIA sia obbligatoria in ogni possibile configurazione di Sanità360; la decisione deve considerare scala, finalità, flussi e criteri applicabili. Per il progetto attuale è prudente predisporla prima del go-live clinico.

Se la DPIA conclude che il trattamento presenta un rischio elevato non mitigato, il titolare deve valutare la consultazione preventiva dell'autorità ai sensi dell'art. 36 GDPR prima di procedere.

## 5. Contenuto minimo della DPIA completa

La valutazione completa deve includere almeno:

1. descrizione sistematica dei trattamenti e delle finalità;
2. categorie di interessati, dati, destinatari e flussi;
3. necessità e proporzionalità rispetto alle finalità;
4. basi giuridiche ex art. 6 e condizioni ex art. 9, definite dal titolare con consulenza qualificata;
5. valutazione dei rischi per diritti e libertà;
6. misure previste per mitigare i rischi e dimostrare la conformità;
7. parere del DPO, se designato;
8. eventuali osservazioni degli interessati o dei loro rappresentanti, ove opportuno;
9. decisione motivata, responsabile, data e approvazione;
10. piano di riesame periodico e in caso di cambiamenti del trattamento.

## 6. Misure da valutare specificamente per Sanità360

- minimizzazione e oscuramento dei dati non necessari prima dell'elaborazione;
- separazione logica e autorizzativa tra studi e reparti;
- cifratura in transito e a riposo e gestione sicura delle chiavi;
- accessi con MFA, privilegi minimi e sessioni revocabili;
- divieto di usare dati dei pazienti per addestramento o miglioramento dei modelli, salvo distinta base giuridica e autorizzazione espressa validata;
- elenco approvato di fornitori, sub-responsabili, paesi e trasferimenti;
- revisione umana obbligatoria degli output AI;
- PDF generato esclusivamente da contenuto approvato dal professionista; protezione del file e del canale di consegna, verifica del destinatario, minimizzazione dei metadati e gestione delle copie;
- retention specifica per documenti, output, log e backup;
- procedure per diritti degli interessati, incidenti, cancellazione e ripristino;
- test indipendenti di sicurezza, isolamento tra tenant e gestione delle vulnerabilità.

## 7. Approvazione e responsabilità

- Titolare del trattamento: **da identificare per ciascuno studio/organizzazione**.
- Referente privacy/DPO: **da identificare, se designato**.
- Fornitore Sanità360: **identità giuridica e contatti da definire prima del servizio commerciale**.
- Consulente legale/privacy: **da incaricare per la revisione**.
- Data valutazione: **da compilare**.
- Esito finale: **NON APPROVATO**.
- Data autorizzazione al trattamento reale: **nessuna**.

## 8. Fonti ufficiali

- Regolamento (UE) 2016/679, artt. 9, 28, 30, 32, 35 e 36: https://eur-lex.europa.eu/eli/reg/2016/679/oj
- Garante per la protezione dei dati personali, elenco delle tipologie di trattamenti soggetti a DPIA (Provvedimento n. 467 dell'11 ottobre 2018): https://www.garanteprivacy.it/web/guest/home/docweb/-/docweb-display/docweb/9058979

**Conclusione:** questo screening non è una DPIA firmata, non certifica la conformità e non autorizza il trattamento. Deve essere aggiornato quando cambiano funzioni, fornitori, scala o categorie di dati.
