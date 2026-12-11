import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sicurezza e stato del servizio",
  description: "Come funzionano gli accessi e quali funzioni di Samuel sono attive.",
};

export default function ProjectStatusPage() {
  return (
    <main className="legal-page">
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

        <h2>Accesso personale con nickname</h2>
        <p>
          Casa e coinquilini e Samuel Finance utilizzano nickname univoco e
          password, senza obbligare a inserire un indirizzo email. La verifica
          avviene lato server tramite Supabase Auth: il browser non riceve
          credenziali amministrative e la password non viene conservata in
          chiaro. Il nickname non concede da solo accesso ai dati: ogni
          operazione continua a usare la sessione autenticata e le regole di
          accesso del database. Un codice di recupero casuale viene mostrato
          una sola volta e salvato nel database soltanto in forma hash; il
          codice precedente viene invalidato dopo il recupero.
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

        <h2>Casa e coinquilini e Samuel Finance</h2>
        <p>
          Queste aree utilizzano account personali. L'accesso ai dati condivisi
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

        <h2>Funzioni in preparazione</h2>
        <p>
          Il collegamento del catalogo dei quiz universitari è ancora in
          preparazione. Le aree non ancora collegate a una fonte reale non devono
          essere considerate servizi attivi o dati verificati.
        </p>

        <h2>Limiti attuali</h2>
        <p>
          Il piano completo di backup e ripristino, le procedure di cancellazione
          dei dati e il canale dedicato per la segnalazione di vulnerabilità
          devono essere verificati e formalizzati prima del lancio pubblico.
          Anche la documentazione sulla privacy è ancora provvisoria.
        </p>
      </div>
    </main>
  );
}
