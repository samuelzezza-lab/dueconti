# Architettura multi-tenant e multi-verticale

Un solo core condiviso (Retell AI, Make.com, Google Calendar/Sheets, WhatsApp Business e Gmail). Ogni cliente è un tenant con un vertical_id, dati di configurazione e risorse esterne isolate.

## Profili inclusi

| Settore | Campi distintivi | Richiami |
|---|---|---|
| Poliambulatori/studi medici | prestazione, regime, recapito; CF solo se indispensabile | controlli e screening approvati |
| Veterinari | proprietario, animale, specie, razza, età, motivo | vaccini, antiparassitari, post-operatorio |
| Estetica/odontoiatria | trattamento, area, preferenza | laser 35 gg indicativi, igiene 180 gg, mantenimento |
| Fisioterapia/riabilitazione | valutazione, professionista, sedute | controlli 30/60/90 gg |
| Officine/carrozzerie/gommisti | targa, marca/modello, km, intervento, scadenze | gomme stagionali, tagliando, revisione |

I periodi sono valori predefiniti modificabili, non prescrizioni. I richiami clinici devono essere approvati dal professionista.

## Componenti

- `verticals.json`: profili e campi configurabili.
- `config.ts`: generatore del System Prompt da tenant + settore.
- `config.ts`: schema Zod comune per webhook, con tenant_id e vertical_id obbligatori e validazione di corrispondenza.
- Retell usa il prompt generato; Make instrada per tenant_id, vertical_id ed event_type.
- Calendar, Sheets, WhatsApp e Gmail devono usare risorse/connessioni separate per tenant.

## Configurazione cliente

Creare un tenant con tenantId, businessName, verticalId, timezone, businessHours, servizi/listino, preparationRules approvate, enabledRecallKeys e riferimenti alle risorse Google/canali. I segreti API non vanno in JSON, prompt, Sheets o repository: usare secret store.

## Esempio webhook veterinario

```json
{
  "event_id": "evt_demo_001",
  "event_type": "lead.created",
  "tenant_id": "vet-demo-001",
  "vertical_id": "veterinary",
  "occurred_at": "2026-12-12T14:00:00+01:00",
  "source": "retell",
  "contact": {
    "name": "Cliente Demo",
    "phone": "+390000000000"
  },
  "request": {
    "service_key": "routine",
    "summary": "Visita ordinaria",
    "status": "new",
    "fields": {
      "animale": "Luna",
      "specie": "cane",
      "razza": "meticcio",
      "eta": "4 anni",
      "motivo": "controllo ordinario"
    }
  }
}
```

## Sicurezza e limiti

- Autenticare webhook (firma/HMAC), validare timestamp, prevenire replay e applicare rate limit.
- Usare event_id come chiave di idempotenza per evitare doppi invii/prenotazioni.
- Non instradare in base al solo numero telefonico: verificare tenant e vertical.
- Minimizzare i dati, rispettare revoche e preferenze dei canali; non inviare dati sanitari a strumenti non autorizzati.
- Per dati sanitari reali verificare GDPR, ruoli e DPA, base giuridica, misure di sicurezza, eventuale DPIA e requisiti AI Act prima del pilota.

## Stato

Questa modifica aggiunge configurazione e contratti dati. Non attiva ancora chiamate Retell, scenari Make, API Google o invii WhatsApp/Gmail: ogni connessione va configurata e testata per tenant.
