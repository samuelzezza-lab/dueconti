# Minimizzazione dei dati nella sincronizzazione calendario

La sincronizzazione degli appuntamenti del gestionale professionale invia al
provider esterno solo i dati necessari a creare l'evento: titolo del lavoro,
intervallo temporale e descrizione inserita esplicitamente dall'operatore.

Il nome del cliente non viene aggiunto automaticamente alla descrizione
esportata. L'endpoint non legge più il nominativo del contatto per costruire
l'evento esterno.

Il collegamento a Google o Microsoft resta subordinato alla configurazione
OAuth e alla disponibilità delle credenziali lato server. L'assenza di tali
segreti non deve essere sostituita da eventi fittizi o da una dichiarazione di
sincronizzazione riuscita.

Questa misura riduce la propagazione automatica di dati personali, ma non
sostituisce una valutazione privacy, un accordo con il provider o le verifiche
sull'eventuale contenuto sensibile inserito liberamente nella descrizione.
