# Make.com — collegamento dei due webhook

Queste istruzioni riguardano esclusivamente il verticale medico della demo. Gli scenari vanno creati nell'account Make collegato dall'utente: da questo repository non è possibile autorizzare Google, creare webhook nel suo account o ottenere gli URL privati.

## Prima di iniziare

1. Crea un Google Sheet chiamato `ClinicPulse Database`.
2. Crea le schede `Slot` e `Registro Prenotazioni AI`.
3. Importa `google-sheets-template.csv` nella scheda `Slot`.
4. Nella scheda `Registro Prenotazioni AI` crea queste intestazioni:
   `booking_id,nome,cognome,telefono,email,prestazione,regime,prezzo_eur,data,inizio,fine,stato,idempotency_key`.
5. In Make collega Google Sheets, Google Calendar e Gmail.

## Scenario 1 — clinicpulse_check_availability

Crea uno scenario con questi moduli, in quest'ordine:

1. **Webhooks > Custom webhook**. Nome: `clinicpulse_check_availability`. Copia l'URL e inseriscilo nella Custom Function Retell `check_availability` usando metodo POST.
2. **Google Sheets > Search Rows**. Spreadsheet: ClinicPulse Database; Sheet: Slot. Filtra per `tenant_id`, `prestazione`, `data`, `regime` ricevuti dal webhook e `stato = libero`. Ordina per `inizio` crescente. Restituisci al massimo due slot.
3. **Webhooks > Webhook response**. Status 200, Content-Type application/json. Restituisci `success: true` e un array `slots` con `start`, `end`, `label`. Se non ci sono righe, restituisci `slots: []`.

Esempio risposta:
```json
{
  "success": true,
  "prestazione": "Ecografia addome completo",
  "slots": [
    {
      "start": "2026-12-14T10:30:00+01:00",
      "end": "2026-12-14T11:00:00+01:00",
      "label": "10:30"
    }
  ]
}
```

## Scenario 2 — clinicpulse_book_appointment

Crea un secondo scenario:

1. **Webhooks > Custom webhook**. Nome: `clinicpulse_book_appointment`. Copia l'URL e inseriscilo nella Custom Function Retell `book_appointment` usando metodo POST.
2. **Google Sheets > Search Rows**. Cerca lo slot esatto per tenant, prestazione, data, ora, regime e stato libero. Cerca anche `idempotency_key` nel registro: se già presente, non creare un secondo evento e restituisci il booking già registrato.
3. Se lo slot non è libero, usa un ramo di errore e restituisci `success: false`, `error: SLOT_UNAVAILABLE`.
4. **Google Calendar > Search Events**. Ricontrolla che non esistano eventi sovrapposti nello stesso calendario.
5. Se l'intervallo è libero, **Google Calendar > Create an Event**. Titolo: `DEMO – {{prestazione}} – {{nome}} {{cognome}}`. Imposta start/end con fuso Europe/Rome. Descrizione: tenant, regime, prezzo demo e booking ID.
6. **Google Sheets > Update a Row**. Aggiorna lo slot a `occupato`.
7. **Google Sheets > Add a Row**. Inserisci i dati nel Registro Prenotazioni AI e salva la idempotency key.
8. Se `email_conferma = true` e l'email è presente, **Gmail > Send an Email**. Oggetto: `Conferma appuntamento – Centro Medico San Marco (DEMO)`. Il testo deve specificare che si tratta di una prenotazione dimostrativa.
9. **Webhooks > Webhook response**. Restituisci `success: true`, `booking_id` e `email_sent` soltanto dopo aver completato le operazioni.

## Importante

- Il modulo Webhook response deve essere alla fine del percorso di successo e nei percorsi di errore.
- Configura la gestione degli errori affinché un errore Gmail non faccia ripetere la creazione dell'evento.
- Make + Google Sheets non forniscono un blocco transazionale dello slot: questa demo va usata con una prenotazione alla volta. Non usarla per prenotazioni reali concorrenti.
- Un timeout dopo la creazione dell'evento richiede verifica tramite idempotency key prima di qualsiasi retry.
- Non allegare istruzioni di preparazione clinica finché non sono state fornite e approvate dalla struttura.
- Non inserire dati sanitari reali.
