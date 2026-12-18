# Sanità360 — registro di verifica normativa e fonti ufficiali

**Data di verifica:** 18 dicembre 2026  
**Ambito:** quadro UE/Italia applicabile al progetto, con fonti primarie e istituzionali.  
**Stato:** verifica documentale normativa; NON è un parere legale, una certificazione, un audit dei fornitori o un'approvazione del trattamento.

Questo registro prevale sulle sintesi normative più vecchie del fascicolo quando vi sia una divergenza. Ogni release deve riesaminare le fonti e la destinazione d'uso.

## 1. Risultati verificati

| Tema | Risultato verificato | Conseguenza per Sanità360 |
|---|---|---|
| GDPR — art. 28 | Il responsabile deve essere scelto tra soggetti che offrano garanzie sufficienti; il contratto deve descrivere oggetto, durata, natura, finalità, dati, interessati, istruzioni, riservatezza, sicurezza, sub-responsabili, assistenza, audit e restituzione/cancellazione. | Il DPA deve essere specifico per cliente e per moduli realmente attivati. La firma deve precedere il trattamento. |
| GDPR — art. 32 | Le misure sono commisurate al rischio e comprendono, ove appropriato, cifratura/pseudonimizzazione, resilienza e capacità di ripristino. | La sola presenza di cifratura o RLS non dimostra conformità: servono prove, test e misure organizzative. |
| GDPR — artt. 35–36 | La DPIA è preventiva quando il trattamento può presentare rischio elevato; il DPO, se designato, è consultato. Se il rischio residuo resta elevato, va valutata la consultazione preventiva dell'autorità. | La DPIA deve riflettere il caso d'uso reale del cliente, le categorie dati, i fornitori, gli accessi, i QR e l'AI. Una bozza generica non è una DPIA approvata. |
| GDPR — art. 9 | I dati relativi alla salute sono categorie particolari. Occorre una condizione dell'art. 9(2), oltre alla base giuridica art. 6 quando richiesta. | Non usare un checkbox di consenso generico come soluzione universale. Il titolare sanitario identifica e documenta il presupposto per ciascuna finalità. |
| Trattamenti per finalità di cura | Il Garante chiarisce che i trattamenti strettamente necessari alla cura, svolti da o sotto la responsabilità di un professionista sanitario soggetto al segreto, possono ricadere nell'art. 9(2)(h) e non richiedere consenso privacy. Trattamenti ulteriori/non necessari richiedono distinta base giuridica. | Sanità360, come fornitore tecnico, non sceglie la base giuridica del medico. Il cliente titolare deve stabilire finalità, necessità, informativa e condizioni applicabili. |
| Registro trattamenti | Il Garante ha chiarito che gli operatori sanitari devono tenere il registro dei trattamenti; non presumere un'esenzione per il piccolo studio. | Fornire un modello di supporto, ma il registro del cliente deve essere verificato e tenuto dal cliente. |
| AI Act — calendario | Il testo consolidato consultato del Reg. (UE) 2024/1689 indica applicazione generale dal 2 agosto 2026, con eccezioni; nel testo consolidato aggiornato, gli obblighi per sistemi ad alto rischio dell'Allegato III decorrono dal 2 dicembre 2027 e quelli collegati a prodotti dell'Allegato I dal 2 agosto 2028. | Non riportare un'unica data di applicazione per ogni obbligo. Mappare ruolo provider/deployer e classificazione per funzione; verificare nuovamente il testo consolidato prima del rilascio. |
| AI literacy | Gli obblighi di alfabetizzazione AI si applicano dal 2 febbraio 2025 secondo l'AI Act. | Predisporre formazione e registrazione effettiva; il documento didattico da solo non prova che la formazione sia stata erogata. |
| MDR — software | Il software è dispositivo medico se il fabbricante gli attribuisce una specifica finalità medica ai sensi del MDR; il software generico usato in ambito sanitario non è automaticamente un dispositivo. | Destinazione d'uso, funzionalità, output e claim commerciali devono essere esaminati insieme. |
| MDR — Regola 11 | Il software che fornisce informazioni usate per decisioni diagnostiche o terapeutiche può essere classe IIa, IIb o III in base all'impatto potenziale; gli altri usi rientrano nella classe I se sono comunque dispositivo medico. | Non dichiarare Sanità360 fuori MDR o classe I senza analisi formale della destinazione d'uso e di ciascun modulo. |
| EHDS | Il Reg. (UE) 2025/327 si applica dal 26 marzo 2027, con obblighi progressivi, incluse tappe 2029 e 2031 per categorie di dati e sistemi EHR. | Non dichiarare interoperabilità EHDS/FSE o conformità EHR prima di verificare ambito, standard, requisiti e date applicabili. |
| PA / ASL | La qualificazione cloud e gli obblighi di procurement vanno verificati sul servizio esatto, sul ruolo del fornitore e sulle regole ACN vigenti al momento della gara. | La qualifica del cloud sottostante non equivale automaticamente a qualifica del SaaS Sanità360. Nessuna dichiarazione di idoneità PA/ASL senza verifica ACN e capitolato. |

## 2. Correzioni e precisazioni da applicare ai documenti precedenti

1. **Consenso sanitario:** non scrivere che ogni trattamento di dati sanitari richiede sempre consenso esplicito. Per finalità di cura strettamente necessarie può applicarsi art. 9(2)(h) GDPR con art. 9(3), alle condizioni indicate dal Garante. Le finalità ulteriori o non necessarie richiedono una base distinta.
2. **Ruoli:** il professionista/struttura è normalmente titolare per le finalità di cura; il gestore SaaS può essere responsabile per i dati trattati su istruzioni. Il gestore può essere titolare autonomo per account, fatturazione e sicurezza. La qualifica va determinata trattamento per trattamento, non imposta soltanto dal contratto.
3. **DPIA:** il titolare del trattamento è responsabile della DPIA; il fornitore assiste con informazioni tecniche e organizzative. Una DPIA del fornitore può essere materiale di supporto, non sostituisce la valutazione del cliente.
4. **DPO:** non affermare che ogni piccolo studio debba nominare un DPO. La designazione dipende dai criteri dell'art. 37 GDPR e dal contesto; l'assenza di DPO non elimina gli altri obblighi.
5. **Termine di 30 giorni per sub-responsabili:** il GDPR richiede informazione sulle modifiche in caso di autorizzazione generale e possibilità di opposizione; non impone un preavviso universale di 30 giorni. Un termine di 30 giorni è una scelta contrattuale negoziabile, non una scadenza fissata dalla legge.
6. **AI Act:** aggiornare i riferimenti alle date usando il testo consolidato consultato il 27 luglio 2026, non vecchie sintesi del calendario originario. Le date non rendono facoltativi gli obblighi già applicabili, inclusa AI literacy.
7. **MDR:** non usare la frase “tutte le funzioni documentali sono fuori MDR”. La valutazione dipende dalla finalità medica attribuita e dal modo in cui l'output viene usato.
8. **EHDS:** non trattarlo come pienamente applicabile dal 2026. La data generale è 26 marzo 2027 con applicazione progressiva.
9. **PA/ASL:** non confondere hosting in UE, certificazione ISO, qualifica del data center, qualifica del cloud e qualificazione del servizio SaaS. Sono verifiche differenti.
10. **Informative:** mantenere separate l'informativa del gestore per i propri trattamenti e quella del titolare sanitario per i pazienti. Il DPA non sostituisce nessuna delle due.

## 3. Clausole contrattuali da considerare negoziali, non obblighi testuali

- Preavviso di 30 giorni per nuovi sub-responsabili: possibile scelta contrattuale; deve essere realisticamente gestibile e coordinata con diritto di opposizione.
- SLA, percentuale uptime, RPO/RTO, tempi di assistenza e penali: non inventare valori. Inserire solo dopo misurazioni, capacità operative e approvazione commerciale.
- Foro competente, limiti di responsabilità, indennizzi, assicurazioni e recesso: revisione legale italiana, soprattutto per clausole onerose e contratti con PA.
- Prezzi, rinnovi, periodi di prova e limiti d'uso: devono essere espliciti nell'ordine commerciale e coerenti con il servizio realmente fornito.

## 4. Fonti ufficiali primarie

### GDPR e dati sanitari
- Regolamento (UE) 2016/679, testo EUR-Lex: https://eur-lex.europa.eu/eli/reg/2016/679/oj
- Versione italiana EUR-Lex: https://eur-lex.europa.eu/legal-content/it/ALL/?uri=CELEX%3A32016R0679
- Garante, chiarimenti sul trattamento dei dati sanitari (doc. web 9091942): https://www.garanteprivacy.it/web/guest/home/docweb/-/docweb-display/docweb/9091942
- Garante, sintesi trattamento dati salute in ambito sanitario: https://www.garanteprivacy.it/documents/10160/0/Trattamento%2Bdi%2Bdati%2Bsulla%2Bsalute%2Bin%2Bambito%2Bsanitario%2Bai%2Bsensi%2Bdel%2BRegolamento%2BUE%2B2016_679

### AI Act
- Regolamento (UE) 2024/1689, testo consolidato EUR-Lex consultato: https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng
- Sintesi ufficiale Commissione europea: https://eur-lex.europa.eu/legal-content/EN/LSU/?uri=oj%3AL_202401689

### MDR e software
- Regolamento (UE) 2017/745: https://eur-lex.europa.eu/eli/reg/2017/745/oj
- Commissione europea, MDCG 2019-11 rev.1 (giugno 2025): https://health.ec.europa.eu/latest-updates/update-mdcg-2019-11-rev1-qualification-and-classification-software-regulation-eu-2017745-and-2025-06-17_en
- Pagina Commissione con documenti MDCG: https://health.ec.europa.eu/medical-devices-sector/new-regulations/guidance-mdcg-endorsed-documents-and-other-guidance_en

### Spazio europeo dei dati sanitari
- Regolamento (UE) 2025/327, testo EUR-Lex: https://eur-lex.europa.eu/eli/reg/2025/327/oj
- Sintesi ufficiale: https://eur-lex.europa.eu/legal-content/IT/LSU/?uri=CELEX%3A32025R0327

## 5. Limiti della verifica

La verifica delle norme non prova:
- che i contratti dei fornitori siano stati firmati o coprano il piano acquistato;
- che tutti i log, backup, metadati e accessi di supporto restino nel SEE;
- che ZDR o training opt-out siano attivi nel tenant Mistral;
- che i cookie/SDK del sito siano stati verificati con un audit browser;
- che i tempi di cancellazione siano rispettati da ogni fornitore;
- che sia stato superato un penetration test indipendente;
- che la prova di restore sia riuscita su un backup reale;
- che una funzione sia fuori MDR o che il sistema sia classificato AI Act in una determinata categoria;
- che una ASL o un ospedale abbia approvato il servizio.

Queste verifiche richiedono evidenze di account, contratti, configurazioni, prove tecniche e valutazioni professionali.

## 6. Stato operativo

**NO-GO invariato** per dati sanitari reali, elaborazione AI sanitaria e QR paziente. Nessuna impostazione provider o gate runtime deve essere attivata sulla base di questo registro. Il documento è un controllo delle fonti normative, non una autorizzazione al rilascio.
