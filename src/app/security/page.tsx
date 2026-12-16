import type { Metadata } from "next";
import { EditorialHeader, EditorialFooter } from "@/components/editorial-navigation";

export const metadata: Metadata = {
  title: "Sicurezza e stato del servizio",
  description: "Come funzionano gli accessi e quali funzioni di Samuel sono attive.",
};

export default function ProjectStatusPage() {
  return (
    <main className="legal-page">
      <EditorialHeader fallbackHref="/" />
      <div>
        <p>TRASPARENZA</p>
        <h1>Sicurezza e stato del servizio</h1>
        <p>
          Samuel contiene funzioni operative che salvano dati nel cloud. Non è
          corretto descrivere l'intero servizio come una semplice anteprima
          dimostrativa: alcune aree sono collegate a database e account reali,
          mentre altre sono ancora in preparazione.
        </p>

        <h2>Accesso a Casa organizzata</h2>
        <p>
          Questa modalità utilizza un codice casuale della casa e una password
          comune. La password viene conservata nel database in forma hash. Tutti
          i membri condividono le stesse credenziali di accesso: i nomi inseriti
          nel gruppo servono a organizzare attività e turni, ma non costituiscono
          una verifica dell'identità personale.
        </p>

        <h2>Account personale Samuel</h2>
        <p>
          Casa e coinquilini e Samuel Finance condividono un account Supabase Auth.
          L'accesso avviene con email e password oppure tramite Google quando
          il provider OAuth è abilitato nel progetto. Le password sono gestite
          da Supabase Auth e non vengono conservate in chiaro da Samuel.
          L'utente può gestire il nome visualizzato e aggiornare la password
          dall'Area utente. Il recupero avviene tramite link inviato all'email
          associata all'account.
        </p>

        <h2>Permessi e accessi</h2>
        <p>
          Le funzioni collegate a un account personale verificano l'identità
          dell'utente prima di consentire l'accesso ai contenuti del relativo
          account o gruppo. Per Casa organizzata, invece, l'accesso avviene con
          il codice della casa e la password condivisa scelta dal gruppo. La
          password viene conservata in forma hash. Le operazioni passano da
          una Edge Function server-side con limiti ai tentativi; gli RPC che
          leggono o modificano i dati della casa non sono più invocabili
          direttamente dal ruolo anonimo. Le tabelle non sono esposte in
          lettura diretta e ogni operazione verifica codice e password.
        </p>
        <p>
          Il codice e la password di Casa organizzata sono una credenziale
          condivisa, non un'identificazione personale: chi li conosce può
          accedere allo spazio del gruppo. Scegli una password non riutilizzata
          altrove e condividila solo con i membri autorizzati.
        </p>

        <h2>Account condiviso tra le aree</h2>
        <p>
          Queste aree utilizzano lo stesso account personale. L'accesso ai dati condivisi
          dipende dall'appartenenza al relativo gruppo e dai permessi configurati
          nel database. Non inserire password bancarie, codici di carte o
          credenziali di altri servizi: Samuel non ne ha bisogno.
        </p>

        <h2>Dati e sincronizzazione</h2>
        <p>
          Spese, scontrini, movimenti e informazioni dei gruppi possono essere
          salvati sui servizi cloud utilizzati dall'applicazione. Le funzioni
          condivise aggiornano i dati tra dispositivi; la frequenza di
          aggiornamento può variare in base alla sezione e alla connessione.
        </p>

        <h2>Quiz universitari e protezione degli accessi</h2>
        <p>
          Il catalogo universitario è collegato a un database dedicato con 25
          facoltà, 551 materie e un archivio di domande. L'avvio delle prove passa
          da una funzione server-side che verifica il token dell'account, richiede
          un indirizzo email confermato, controlla la materia attiva e applica
          limiti alle richieste per account e connessione. I tentativi, le domande
          assegnate e le risposte vengono registrati lato server; il browser non
          decide autonomamente quali domande siano disponibili.
        </p>
        <h2>Flashcard universitarie</h2>
        <p>
          La struttura dati delle flashcard è predisposta per tutte le 551 materie.
          Le schede vengono mostrate agli utenti soltanto dopo l'approvazione
          qualitativa. La coda di preparazione contiene le materie e i relativi
          argomenti disponibili; una materia non viene dichiarata completa finché
          le schede non sono state create e verificate.
        </p>

        <h2>Limiti attuali</h2>
        <p>
          Il piano completo di backup e ripristino, le procedure di cancellazione
          dei dati e il canale dedicato per la segnalazione di vulnerabilità
          devono essere verificati e formalizzati prima del lancio pubblico.
          Anche la documentazione sulla privacy è ancora provvisoria.
        </p>
      </div>
      <EditorialFooter />
    </main>
  );
}
