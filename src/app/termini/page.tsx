import Link from "next/link";
import {EditorialHeader,EditorialFooter} from "@/components/editorial-navigation";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Termini di utilizzo",
  description: "Regole per l'utilizzo degli strumenti e delle informazioni disponibili su Samuel.",
};

export default function TerminiPage() {
  return (
    <main className="legal-page"><EditorialHeader fallbackHref="/" />
      <div>
        <p>CONDIZIONI DEL SERVIZIO</p>
        <h1>Termini di utilizzo</h1>
        <p>Ultimo aggiornamento: 11 dicembre 2026.</p><p>Gestore del progetto: Samuel Zezza.</p>

        <h2>1. A cosa si applicano</h2>
        <p>
          Questi termini descrivono le regole generali per utilizzare Samuel e
          i suoi strumenti digitali, tra cui ricerca di offerte, confronto
          della spesa, gestione della casa, strumenti finanziari e contenuti
          informativi o didattici. Alcune funzioni possono essere introdotte,
          modificate o rese disponibili in momenti diversi.
        </p>

        <h2>2. Informazioni su offerte e prezzi</h2>
        <p>
          Le offerte, i prezzi, la disponibilità dei prodotti e le condizioni
          promozionali provengono anche da servizi e fonti esterne. Possono
          cambiare in base al punto vendita, alla data, alla zona, alla carta
          fedeltà, alla quantità acquistata o ad altre condizioni del venditore.
          Samuel organizza e mostra le informazioni disponibili, ma non vende i
          prodotti, non stabilisce i prezzi dei supermercati e non garantisce
          che una promozione sia ancora valida o disponibile in ogni negozio.
        </p>
        <p>
          Prima di effettuare un acquisto, controlla sempre il prezzo e le
          condizioni direttamente presso il punto vendita o sul volantino
          ufficiale. Un risultato non disponibile non significa che il
          supermercato non venda quel prodotto.
        </p>

        <h2>3. Ricerca dei punti vendita e mappe</h2>
        <p>
          La ricerca dei negozi può utilizzare servizi di localizzazione e
          mappe di terze parti. Indirizzi, distanze, orari e risultati sono
          indicativi e possono essere incompleti o non aggiornati. I link
          esterni aprono servizi soggetti ai rispettivi termini e alle
          rispettive informative.
        </p>

        <h2>4. Account, gruppi e codici condivisi</h2>
        <p>
          Alcune funzioni richiedono un account personale; altre permettono
          l'accesso a un gruppo tramite un codice e una password condivisi.
          Chi crea o gestisce un gruppo deve custodire le credenziali e
          condividerle soltanto con le persone autorizzate. Ogni partecipante
          deve evitare di inserire dati di altre persone senza averne titolo.
          Le credenziali non devono essere riutilizzate su altri servizi.
        </p>
        <p>
          Puoi iniziare in modalità ospite per 7 giorni senza creare un account. L’accesso ospite consente di utilizzare le funzioni pubbliche e gli strumenti che non richiedono sincronizzazione personale. Per usare Finanze, Casa e coinquilini, avviare quiz o utilizzare le flashcard è necessario un account tramite email o Google, quando disponibile. Casa organizzata resta accessibile senza account personale tramite il proprio codice e la propria password condivisi. I dati della modalità ospite non vengono sincronizzati tra dispositivi.
        </p>
        <p>
          Le informazioni inserite in uno spazio condiviso possono essere
          visibili agli altri membri autorizzati dello stesso spazio. Non
          inserire password bancarie, codici di carte o credenziali di servizi
          esterni: Samuel non ne ha bisogno.
        </p>

        <h2>Quiz universitari e limiti di utilizzo</h2>
        <p>
          Per ogni materia sono previsti cinque quiz gratuiti nell'arco di 24 ore.
          Il limite è applicato separatamente a ciascuna materia e account. Quando
          il limite viene raggiunto, i nuovi tentativi per quella materia tornano
          disponibili allo scadere della finestra indicata nell'applicazione.
          Quando il pagamento sarà attivo, potrà essere proposto uno sblocco
          una tantum della materia al prezzo mostrato prima dell'acquisto.
          Nessun pagamento o sblocco viene effettuato senza una transazione
          verificata dal fornitore di pagamento.
        </p>

        <h2>5. Uso corretto del servizio</h2>
        <p>
          L'utente si impegna a usare Samuel in modo lecito e a non tentare di
          accedere a gruppi, account, dati o sistemi altrui; non interferire
          con il funzionamento del servizio; non inviare contenuti illeciti,
          ingannevoli o dannosi; non automatizzare richieste in modo da
          compromettere la disponibilità del sito.
        </p>

        <h2>6. Dati inseriti dagli utenti</h2>
        <p>
          L'utente è responsabile della correttezza e della legittimità dei
          dati che inserisce, inclusi nomi, spese, descrizioni, fotografie e
          documenti. Le informazioni condivise devono essere pertinenti alla
          funzione utilizzata e non devono contenere dati non necessari di
          altre persone.
        </p>

        <h2>7. Disponibilità e modifiche</h2>
        <p>
          Samuel viene migliorato nel tempo. Funzioni, fonti esterne e
          disponibilità possono cambiare; possono verificarsi interruzioni
          dovute a manutenzione, problemi tecnici o indisponibilità dei
          fornitori. Quando possibile, le modifiche rilevanti saranno
          comunicate sul servizio.
        </p>

        <h2>8. Servizi di terze parti</h2>
        <p>
          Alcune funzioni dipendono da fornitori esterni, tra cui servizi per
          offerte, mappe, infrastruttura cloud e archiviazione. L'utilizzo dei
          servizi esterni può essere soggetto a condizioni separate. Samuel
          non controlla i contenuti, la disponibilità o le politiche di tali
          fornitori.
        </p>

        <h2>9. Proprietà intellettuale</h2>
        <p>
          Il nome, il marchio, l'interfaccia, il codice e i contenuti originali
          di Samuel sono tutelati dalle norme applicabili. È vietato copiarli,
          ripubblicarli o utilizzarli per scopi commerciali senza
          autorizzazione, salvo i casi consentiti dalla legge. I marchi e i
          contenuti di terze parti restano dei rispettivi titolari.
        </p>

        <h2>10. Privacy</h2>
        <p>
          Il trattamento dei dati personali è descritto nella
          <Link href="/privacy"> pagina Privacy</Link>. Questi termini non
          sostituiscono l'informativa privacy né le eventuali informative dei
          servizi esterni.
        </p>

        <h2>11. Diritti inderogabili</h2>
        <p>
          Nulla in questi termini limita i diritti riconosciuti agli utenti
          dalle norme imperative applicabili, incluse le tutele previste per
          i consumatori.
        </p>

        <h2>12. Identità del gestore</h2><p>Il progetto Samuel è ideato e gestito da Samuel Zezza.</p>
        <p>
          Il recapito email e l'indirizzo per le comunicazioni formali devono essere aggiunti prima dell'apertura definitiva del servizio. Non vengono pubblicati recapiti non verificati.
        </p>
      </div><EditorialFooter />
    </main>
  );
}
