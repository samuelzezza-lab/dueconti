import type { Metadata } from "next";
import {EditorialHeader,EditorialFooter} from "@/components/editorial-navigation";

export const metadata: Metadata = {
  title: "Privacy e trattamento dei dati",
  description: "Informazioni sui dati utilizzati dalle funzioni di Samuel.",
};

export default function PrivacyPage() {
  return (
    <main className="legal-page"><EditorialHeader fallbackHref="/" />
      <div>
        <p>INFORMAZIONI SUL TRATTAMENTO DEI DATI</p>
        <h1>Privacy e trattamento dei dati</h1><p>Ultimo aggiornamento: 11 dicembre 2026.</p><p><strong>Titolare del trattamento:</strong> Samuel Zezza, ideatore e gestore del progetto Samuel. Il recapito diretto per le richieste privacy deve essere pubblicato prima dell'apertura definitiva del servizio.</p>
        <p>
          Samuel non è una demo priva di salvataggio: alcune funzioni raccolgono e
          conservano dati nel cloud per permettere l'accesso e la sincronizzazione
          tra dispositivi. Questa pagina descrive in modo preliminare i dati
          trattati dalle funzioni attualmente presenti.
        </p>
        <p>
          <strong>Informativa provvisoria:</strong> prima della pubblicazione definitiva devono essere completati il recapito del titolare, le basi giuridiche specifiche per ciascuna finalità, i tempi di conservazione,
          le modalità di cancellazione e tutte le informazioni richieste dalla
          normativa applicabile. Non considerare questa pagina un'informativa
          legale completa.
        </p>

        <h2>Casa organizzata</h2>
        <p>
          Quando crei o utilizzi una casa condivisa vengono trattati il nome della
          casa, un codice di accesso, la password in forma protetta, i nomi scelti
          dai membri, le attività, le assegnazioni, le date e gli impegni del
          calendario. Il codice e la password sono condivisi tra i membri: non
          vengono creati account personali per questa modalità.
        </p>

        <h2>Casa e coinquilini</h2>
        <p>
          Questa funzione utilizza un account personale Supabase Auth con email e
          password oppure, quando il provider è configurato, accesso tramite
          Google. Può trattare l'indirizzo email, il nome visualizzato e un
          identificativo tecnico interno dell'account,
          l'appartenenza al gruppo, le spese, gli scontrini, le fotografie degli
          scontrini, i prodotti, gli importi, le quote individuali, i pagamenti
          e le informazioni necessarie a calcolare i saldi tra coinquilini.
          Le password sono gestite da Supabase Auth e non vengono salvate in
          chiaro da Samuel. Il recupero della password avviene tramite un link
          inviato all'indirizzo email associato all'account.
        </p>

        <h2>Samuel Finance</h2>
        <p>
          Le funzioni finanziarie utilizzano lo stesso account Supabase Auth con
          email e password oppure accesso tramite Google, quando configurato.
          Possono conservare bilanci personali o condivisi, entrate,
          uscite, categorie, descrizioni, date, note, budget, obiettivi di
          risparmio e pagamenti ricorrenti. I movimenti sono inseriti
          manualmente: Samuel non richiede le credenziali di accesso al conto
          bancario. Per recuperare una password dimenticata è possibile richiedere un link
          di reimpostazione all'indirizzo email dell'account.
        </p>

        <h2>Cookie tecnici e archiviazione locale</h2><p>Il sito può utilizzare l’archiviazione locale del browser per ricordare preferenze, percorso scelto, città e informazioni tecniche necessarie al funzionamento delle sessioni. La modalità ospite conserva sul dispositivo soltanto l’orario di inizio e di scadenza dell’accesso, per un massimo di 7 giorni: non crea un account e non invia al server un’identità ospite. Le funzioni Finanze, Casa e coinquilini e gli strumenti universitari richiedono un account per sincronizzare i relativi dati. Casa organizzata utilizza invece un codice e una password condivisi, senza account personale. Questi strumenti non sono presentati come cookie pubblicitari. Al momento della verifica del repository non risultano installati tag AdSense o script di pubblicità comportamentale. Prima di introdurre strumenti non essenziali, saranno descritte le tecnologie utilizzate e raccolte le scelte richieste dalla normativa.</p>

        <h2>Dati salvati nel browser e posizione</h2>
        <p>
          Alcune preferenze, come il percorso scelto e la città impostata, possono
          essere conservate nel browser. Per le funzioni basate sulla vicinanza
          possono essere utilizzate le coordinate del dispositivo, solo quando
          autorizzi la geolocalizzazione del browser.
        </p>

        <h2>Ricerca offerte e punti vendita</h2>
        <p>
          Quando scegli un comune e cerchi un prodotto, Samuel tratta il nome
          del comune, le coordinate geografiche associate al comune selezionato
          e il testo della ricerca per individuare offerte nella zona. Se non
          sono disponibili offerte nel comune, la funzione può cercare offerte
          nei punti vendita più vicini e mostrare la località di provenienza.
          Le coordinate del comune selezionato non equivalgono alla posizione
          GPS in tempo reale del dispositivo.
        </p>
        <p>
          Per recuperare le offerte viene interrogato il servizio esterno
          Prezzi in Vista. Se chiedi di visualizzare i punti vendita di
          un'insegna, la richiesta viene inoltrata a Google Places. Aprendo un
          risultato su Google Maps si applicano anche le condizioni e
          l'informativa privacy di Google.
        </p>

        <h2>Quiz e flashcard universitarie</h2>
        <p>
          Se utilizzi gli strumenti universitari, vengono trattati l'identificativo
          dell'account, l'identificativo della materia selezionata, i tentativi
          avviati, gli identificativi delle domande assegnate, le risposte inviate,
          i risultati e le informazioni necessarie ad applicare i limiti gratuiti
          per materia. La materia attiva viene associata all'account per mantenere
          coerente il percorso di studio. Per le flashcard, quando disponibili,
          vengono inoltre registrate le schede studiate, le valutazioni personali
          e le date previste per i ripassi. Le flashcard approvate sono contenuti
          condivisi; i progressi restano separati per singolo account.
        </p>

        <h2>Fornitori e servizi esterni</h2>
        <p>
          L'applicazione utilizza Cloudflare per la distribuzione del sito e
          Supabase per alcune funzioni di autenticazione, database e
          archiviazione. In base alla funzione utilizzata possono intervenire
          anche servizi esterni per mappe, ricerca di luoghi, ricette e lettura
          automatica degli scontrini. I fornitori e i relativi ruoli devono
          essere riportati nell'informativa definitiva con le informazioni
          contrattuali e i trasferimenti eventualmente applicabili.
        </p>

        <h2>Pubblicità e tecnologie di tracciamento</h2><p>Al momento della verifica del codice non risultano integrati tag pubblicitari AdSense né script pubblicitari di Google. Se la pubblicità verrà attivata, questa informativa sarà aggiornata prima della pubblicazione degli annunci per descrivere cookie, identificatori, dati trattati dai partner pubblicitari, finalità e modalità di scelta. Per il traffico nello Spazio economico europeo, nel Regno Unito e in Svizzera sarà configurata una CMP certificata da Google e integrata con il Transparency and Consent Framework di IAB, secondo i requisiti applicabili. Non verranno attivati tag pubblicitari prima della configurazione del consenso.</p><h2>Diritti delle persone interessate</h2><p>Nei casi previsti dalla normativa puoi chiedere accesso, rettifica, cancellazione, limitazione, opposizione e portabilità dei dati, oltre a revocare un consenso quando il trattamento si basa su di esso. Puoi inoltre proporre reclamo al <a href="https://www.garanteprivacy.it/" target="_blank" rel="noreferrer">Garante per la protezione dei dati personali</a>. Le modalità operative e il recapito del titolare devono essere completati prima del lancio.</p><h2>Finalità</h2>
        <p>
          I dati sono utilizzati per fornire le funzioni richieste, mantenere
          sincronizzati i contenuti condivisi, calcolare spese e saldi, gestire
          gli accessi e mantenere il servizio operativo.
        </p>

        <h2>Conservazione, cancellazione e diritti</h2>
        <p>
          La cancellazione dell’account può essere richiesta dall’Area utente.
          La procedura elimina i dati personali collegati all’account nei database
          dell’applicazione, inclusi profilo, dati finanziari e della casa con
          coinquilini, fotografie degli scontrini, tentativi e progressi di quiz
          e flashcard. Le immagini vengono rimosse dall’archiviazione e le sessioni
          attive vengono revocate. Nelle case con altri membri, la proprietà viene
          trasferita a un membro restante quando necessario; i dati dello spazio
          autonomo “Casa organizzata”, che usa un codice e una password condivisi
          e non è collegato all’account personale, devono essere gestiti
          separatamente.
        </p>
        <p>
          I periodi definitivi di conservazione e le procedure di esportazione
          devono ancora essere formalizzati e pubblicati. Prima del lancio
          definitivo devono essere indicati anche il recapito del titolare, le
          basi giuridiche specifiche e i destinatari dei dati.
        </p>

        <h2>Contatti del titolare</h2>
        <p>
          Il titolare del trattamento è Samuel Zezza. L'indirizzo email dedicato e gli eventuali recapiti postali non sono ancora stati forniti e non vengono inventati. Questa informativa resta quindi da completare prima dell'attivazione di strumenti pubblicitari e della richiesta di approvazione AdSense.
        </p>
      </div><EditorialFooter />
    </main>
  );
}
