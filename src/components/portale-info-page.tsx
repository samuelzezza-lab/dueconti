export type PortaleInfoKind = "about" | "sources" | "privacy" | "terms";

const pages: Record<PortaleInfoKind, { eyebrow: string; title: string; intro: string; sections: { title: string; paragraphs: string[] }[]; notice?: string }> = {
  about: {
    eyebrow: "IL PROGETTO",
    title: "Un portale utile, senza complicazioni.",
    intro: "Portale Italia nasce per riunire strumenti pratici che aiutano a orientarsi tra diritti, appuntamenti e spese quotidiane.",
    sections: [
      { title: "Perché esiste", paragraphs: ["Informazioni e procedure sono spesso sparse tra siti diversi, moduli e pagine difficili da trovare. Portale Italia prova a rendere il primo passo più semplice, con un punto di partenza gratuito e comprensibile.", "L'obiettivo è aiutare le persone a trovare informazioni e fonti verificabili, senza promettere risultati che dipendono da aziende, strutture o negozi."] },
      { title: "Cosa puoi fare", paragraphs: ["Puoi orientarti su rimborsi e reclami, cercare pagine pubbliche per prenotare, seguire le offerte disponibili nei volantini e impostare monitoraggi di prezzo salvati sul server."] },
      { title: "Cosa non facciamo", paragraphs: ["Non effettuiamo prenotazioni, non accediamo alle agende private, non inviamo reclami per conto tuo e non garantiamo prezzi o disponibilità. Le decisioni finali restano sempre tue e vanno verificate con la fonte ufficiale."] }
    ]
  },
  sources: {
    eyebrow: "TRASPARENZA",
    title: "Fonti e metodo.",
    intro: "Indichiamo da dove arrivano i dati e cosa puoi aspettarti da ciascuna funzione.",
    sections: [
      { title: "Offerte e prezzi dei volantini", paragraphs: ["La ricerca offerte usa l'API pubblica di Prezzi in Vista, senza chiave API. I risultati provengono dai volantini disponibili e ogni scheda rimanda alla pagina dell'offerta sul sito della fonte.", "I prezzi sono indicativi e possono dipendere dal punto vendita, dal periodo e da condizioni come tessere fedeltà o quantità minime. Fa fede il prezzo esposto dal negozio."] },
      { title: "Ricerca di appuntamenti e procedure", paragraphs: ["Le ricerche di pagine pubbliche usano DuckDuckGo. I risultati sono collegamenti da verificare: non rappresentano disponibilità in tempo reale e non confermano un appuntamento."] },
      { title: "Posizione e prossimità", paragraphs: ["La posizione del dispositivo viene richiesta solo se premi «Usa la mia posizione». Le coordinate sono inoltrate al servizio Prezzi in Vista per filtrare i negozi entro il raggio scelto tra 5, 10, 20 o 30 km. Portale Italia non salva queste coordinate nel profilo o in un account."] },
      { title: "Mappe e punti vendita", paragraphs: ["La mappa dei negozi usa OpenStreetMap (© OpenStreetMap contributors). I punti vendita e le relative coordinate provengono dai risultati di Prezzi in Vista; la mappa mostra il negozio selezionato e viene caricata soltanto su richiesta. L’uso dei dati cartografici è soggetto alla licenza Open Database License (ODbL): https://www.openstreetmap.org/copyright."] },
      { title: "Collegamenti utili", paragraphs: ["Sito ufficiale: https://www.prezzinvista.it/ — API e documentazione: https://www.prezzinvista.it/developers/ — condizioni d'uso: https://www.prezzinvista.it/condizioni-uso/."] }
    ]
  },
  privacy: {
    eyebrow: "DATI PERSONALI",
    title: "Informativa privacy.",
    intro: "Questa pagina descrive i trattamenti tecnici della versione attuale di Portale Italia, che non richiede account e non gestisce pagamenti.",
    notice: "Informativa preliminare: prima della pubblicazione definitiva devono essere completati i dati identificativi e i recapiti del titolare del trattamento.",
    sections: [
      { title: "Dati che inserisci", paragraphs: ["Quando cerchi un appuntamento, il testo della richiesta viene inviato dal server di Portale Italia a DuckDuckGo per ottenere risultati pubblici. Quando cerchi offerte, il prodotto, il comune o le coordinate scelte vengono inoltrati a Prezzi in Vista tramite la sua API.", "Non chiediamo nome, email, password, dati di pagamento o documenti personali. Non inserire dati sanitari o informazioni riservate nelle ricerche."] },
      { title: "Monitoraggi di prezzo", paragraphs: ["Quando attivi un monitoraggio, il prodotto cercato, il comune e il prezzo obiettivo vengono salvati nel database Supabase di Portale Italia. Il server conserva il monitoraggio e gli eventi rilevati; il browser conserva un codice casuale di recupero, mentre nel database viene conservato soltanto il suo hash. Il codice permette di recuperare o eliminare il monitoraggio anche da un altro dispositivo: conservalo con cura e non condividerlo.", "Per prevenire abusi viene conservata anche un'impronta hash dell'indirizzo IP, non l'indirizzo IP in chiaro nella tabella dei monitoraggi. I monitoraggi scadono dopo 365 giorni e possono essere messi in pausa o eliminati dall'interfaccia.", "Il motore interroga i volantini di Prezzi in Vista con intervallo minimo orario anche quando il sito è chiuso. Gli eventi restano nel database e sono visibili quando torni sul sito. Se attivi le notifiche push, Portale Italia registra l'endpoint del servizio push scelto dal browser e le chiavi crittografiche della sottoscrizione, associandoli al monitoraggio. Questi dati servono esclusivamente a recapitare gli avvisi richiesti e vengono eliminati quando disattivi le notifiche, elimini il monitoraggio o la sottoscrizione risulta scaduta. Puoi revocare il permesso anche dalle impostazioni del browser. Il servizio non richiede un account né un provider commerciale di notifiche. Le notifiche push sono facoltative; su iPhone e iPad richiedono l'app web aggiunta alla schermata Home."] },
      { title: "Posizione", paragraphs: ["La geolocalizzazione non viene richiesta automaticamente. Se premi il pulsante dedicato, il browser chiede il consenso e Portale Italia inoltra latitudine e longitudine a Prezzi in Vista per cercare negozi entro il raggio selezionato tra 5, 10, 20 o 30 km. Puoi rimuovere la posizione prima di una nuova ricerca."] },
      { title: "Fornitori e dati tecnici", paragraphs: ["Il sito è distribuito tramite l'infrastruttura Cloudflare. Il foglio di stile richiede inoltre i font DM Sans e Manrope tramite Google Fonts: durante il caricamento Google può ricevere l’indirizzo IP e i dati tecnici della connessione. Puoi consultare l’informativa Google: https://policies.google.com/privacy. I fornitori tecnici possono trattare dati di connessione e log necessari a sicurezza, funzionamento e prevenzione degli abusi. Le ricerche possono essere inoltrate ai servizi esterni indicati nella pagina Fonti e metodo. La mappa dei punti vendita è fornita da OpenStreetMap e viene caricata soltanto se scegli «Mostra mappa» o «Apri su OpenStreetMap». Mostra le coordinate pubbliche del negozio selezionato, non la posizione del dispositivo. In quel momento il browser contatta i server di OpenStreetMap, che possono ricevere l’indirizzo IP e i dati tecnici della connessione. Per maggiori informazioni consulta l’informativa di OpenStreetMap: https://osmfoundation.org/wiki/Privacy_Policy.", "La versione attuale non prevede account, pagamenti o pubblicità personalizzata. I monitoraggi sono sincronizzati tramite il database del servizio e non richiedono un account.", "Per il trattamento dei dati svolto direttamente da Prezzi in Vista, consulta la sua informativa: https://www.prezzinvista.it/privacy-policy-2/."] },
      { title: "Titolare e diritti", paragraphs: ["Il titolare del trattamento è Samuel Zezza. I recapiti e gli ulteriori dati identificativi del titolare non sono pubblicati in questa versione e dovranno essere completati prima dell'apertura pubblica definitiva. Per questo motivo questa informativa è da considerarsi preliminare e non sostituisce una valutazione legale sul trattamento effettivamente attivato."] }
    ]
  },
  terms: {
    eyebrow: "CONDIZIONI DEL SERVIZIO",
    title: "Termini di utilizzo.",
    intro: "Portale Italia offre gratuitamente strumenti informativi per orientarsi tra procedure, prenotazioni e offerte.",
    notice: "Gestore del portale: Samuel Zezza. I recapiti e gli ulteriori dati identificativi non sono pubblicati in questa versione; queste condizioni restano preliminari fino al loro completamento.",
    sections: [
      { title: "Uso gratuito", paragraphs: ["Le funzioni disponibili sono offerte senza abbonamento e senza pagamento. Il servizio può essere aggiornato, limitato o sospeso per manutenzione o per ragioni tecniche."] },
      { title: "Rimborsi e reclami", paragraphs: ["I contenuti sono orientativi e non costituiscono consulenza legale, fiscale o professionale. Le condizioni e i diritti dipendono dal caso concreto: verifica sempre le fonti ufficiali e le condizioni applicabili. Portale Italia non invia reclami né richieste di rimborso al posto tuo."] },
      { title: "Prenotazioni", paragraphs: ["La ricerca individua pagine pubbliche e canali di contatto. Non accede alle agende private, non mostra disponibilità in tempo reale e non conclude prenotazioni. L'appuntamento esiste solo dopo la conferma della struttura."] },
      { title: "Prezzi e monitoraggi", paragraphs: ["Le offerte provengono dai volantini indicizzati da Prezzi in Vista e possono essere soggette a disponibilità, periodo e condizioni del negozio. Il prezzo esposto dal punto vendita prevale. I monitoraggi vengono conservati sul server e controllati con cadenza oraria anche a pagina chiusa. Gli eventi restano consultabili al ritorno sul sito. Gli avvisi locali richiedono il browser aperto; le notifiche push sono facoltative e possono arrivare anche a sito chiuso, dopo il consenso del browser e l’attivazione sul singolo monitoraggio. Su iPhone e iPad è necessario aggiungere il sito alla schermata Home. Non sono previste notifiche email."] },
      { title: "Responsabilità e fonti esterne", paragraphs: ["Portale Italia non è il venditore dei prodotti né il gestore dei servizi di prenotazione. I collegamenti esterni sono forniti per consultare le fonti: verifica sempre prezzi, condizioni, orari e procedure direttamente presso il soggetto competente."] }
    ]
  }
};

export default function PortaleInfoPage({ kind }: { kind: PortaleInfoKind }) {
  const page = pages[kind];
  return <main className="pi-info-page">
    <header className="pi-info-header"><a href="/" className="pi-info-brand"><span>PI</span> Portale Italia</a><a href="/">Torna al portale ↗</a></header>
    <article className="pi-info-content">
      <div className="pi-eyebrow">{page.eyebrow}</div>
      <h1>{page.title}</h1>
      <p className="pi-info-intro">{page.intro}</p>
      {page.notice && <div className="pi-info-notice">{page.notice}</div>}
      {page.sections.map(section => <section key={section.title}><h2>{section.title}</h2>{section.paragraphs.map((paragraph,i) => <p key={i}>{paragraph.split(" ").map((part,index)=><span key={index}>{index>0?" ":""}{part.startsWith("http")?<a key={index+"link"} href={part.replace(/[.,]+$/,"")} target="_blank" rel="noreferrer">{part}</a>:part}</span>)}</p>)}</section>)}
    </article>
    <footer className="pi-info-footer"><a href="/fonti">Fonti e metodo</a><a href="/privacy">Privacy</a><a href="/termini">Termini</a></footer>
  </main>;
}
