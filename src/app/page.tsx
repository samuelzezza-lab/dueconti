"use client";

import { useMemo, useState } from "react";

type Priority = "U" | "B" | "D" | "P";
type Service = "visita" | "esame";

const priorityInfo: Record<Priority, { label: string; daysVisit: number; daysExam: number; short: string }> = {
  U: { label: "Urgente", daysVisit: 3, daysExam: 3, short: "entro 72 ore" },
  B: { label: "Breve", daysVisit: 10, daysExam: 10, short: "entro 10 giorni" },
  D: { label: "Differibile", daysVisit: 30, daysExam: 60, short: "30 giorni visite · 60 giorni esami" },
  P: { label: "Programmabile", daysVisit: 120, daysExam: 120, short: "entro 120 giorni" }
};

function dayDiff(a: string, b: string): number | null {
  if (!a || !b) return null;
  const start = new Date(a + "T12:00:00");
  const end = new Date(b + "T12:00:00");
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  return Math.round((end.getTime() - start.getTime()) / 86400000);
}
function fmtDate(value: string) {
  return value ? new Date(value + "T12:00:00").toLocaleDateString("it-IT") : "—";
}

export default function Home() {
  const [service, setService] = useState<Service>("visita");
  const [prestazione, setPrestazione] = useState("");
  const [priority, setPriority] = useState<Priority>("D");
  const [prescriptionDate, setPrescriptionDate] = useState("");
  const [requestDate, setRequestDate] = useState("");
  const [offeredDate, setOfferedDate] = useState("");
  const [region, setRegion] = useState("Piemonte");
  const [calculated, setCalculated] = useState(false);
  const [name, setName] = useState("");
  const [cityAsl, setCityAsl] = useState("");
  const [provider, setProvider] = useState("");
  const [draft, setDraft] = useState("");

  const waitingDays = useMemo(() => dayDiff(requestDate, offeredDate), [requestDate, offeredDate]);
  const maxDays = service === "visita" ? priorityInfo[priority].daysVisit : priorityInfo[priority].daysExam;
  const valid = waitingDays !== null && waitingDays >= 0 && !!prescriptionDate && prescriptionDate <= requestDate;
  const exceeded = valid && waitingDays! > maxDays;
  const excessDays = valid ? Math.max(0, waitingDays! - maxDays) : 0;

  function calculate() {
    setCalculated(true);
    setDraft("");
  }
  function createDraft() {
    const text = [
      "OGGETTO: Richiesta di verifica e attivazione del percorso di tutela per il rispetto dei tempi massimi di attesa",
      "",
      "All’attenzione dell’Ufficio competente per i tempi di attesa / URP",
      "Azienda sanitaria: " + (cityAsl || "[Comune / ASL da completare]"),
      "",
      "Il/La sottoscritto/a " + (name || "[Nome e cognome]") + " chiede la verifica della prenotazione della seguente prestazione erogata in regime SSN:",
      "Prestazione: " + (prestazione || (service === "visita" ? "Visita specialistica" : "Esame diagnostico")),
      "Tipologia: " + (service === "visita" ? "Visita specialistica" : "Esame diagnostico"),
      "Classe di priorità indicata in ricetta: " + priority + " (" + priorityInfo[priority].label + ")",
      "Regione: " + region,\n      "Data prescrizione: " + fmtDate(prescriptionDate),
      "Data richiesta al CUP: " + fmtDate(requestDate),
      "Prima data proposta: " + fmtDate(offeredDate),
      "Struttura / CUP: " + (provider || "[Struttura o CUP]"),
      "Attesa calcolata: " + waitingDays + " giorni; riferimento nazionale indicativo: " + maxDays + " giorni.",
      "",
      "Chiedo di verificare, alla luce della normativa nazionale e del Piano regionale applicabile, se sussistano i presupposti per l’attivazione del percorso di tutela e per l’individuazione di una soluzione alternativa che garantisca la prestazione nei tempi previsti, secondo le modalità e le condizioni applicabili.",
      "",
      "Resto in attesa di un riscontro scritto e delle indicazioni operative per procedere.",
      "",
      "Cordiali saluti",
      name || "[Nome e cognome]",
      "[Recapito da aggiungere prima dell’invio]",
      "",
      "Allegati da valutare: prescrizione SSN e promemoria di prenotazione/CUP. Non inviare dati ulteriori non richiesti."
    ].join("\n");
    setDraft(text);
  }
  async function copyDraft() {
    if (draft && navigator.clipboard) await navigator.clipboard.writeText(draft);
  }
  function downloadDraft() {
    if (!draft) return;
    const blob = new Blob([draft], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "bozza-richiesta-nei-tempi.txt"; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main>
      <header className="topbar"><a className="brand" href="#" aria-label="Nei Tempi, home"><span className="brand-mark">N</span><span>nei tempi<small>IL TUO TEMPO, IL TUO DIRITTO</small></span></a><a className="top-link" href="#controllo">Controlla gratis <span>↘</span></a></header>
      <section className="hero">
        <div className="hero-inner">
          <div className="eyebrow"><span className="pulse" /> INFORMAZIONE E TUTELA PER I PAZIENTI SSN</div>
          <h1>Ti hanno dato un appuntamento <em>tra mesi?</em></h1>
          <p className="hero-lead">Controlla in 30 secondi se la tua attesa supera i tempi di riferimento e se puoi chiedere la verifica del percorso di tutela.</p>
          <p className="hero-legal">Ai sensi dell’art. 3 del D.Lgs. 124/1998 e dell’art. 3 del D.L. 73/2024, il SSN prevede tempi massimi e percorsi di tutela quando il primo accesso non è garantito nei tempi previsti. L’applicazione concreta dipende anche dalle regole regionali e della tua ASL.</p>
          <a className="primary-button" href="#controllo">Verifica gratuitamente <span>↓</span></a>
          <div className="hero-note"><span>✓</span> Gratuito · Nessuna registrazione · I dati restano sul tuo dispositivo</div>
        </div>
        <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="clock"><div className="clock-face"><span className="clock-hand hour"/><span className="clock-hand minute"/><i/></div><div className="clock-caption">IL TEMPO CONTA</div></div><div className="floating-card"><b>30 / 60</b><span>giorni di riferimento<br/>per priorità D</span></div></div>
      </section>

      <section className="trust-strip"><div><b>30 secondi</b><span>per il primo controllo</span></div><div><b>4 priorità</b><span>U · B · D · P</span></div><div><b>Bozza pronta</b><span>da personalizzare e inviare</span></div></section>

      <section className="calculator-section" id="controllo">
        <div className="section-wrap">
          <div className="section-kicker">IL PRIMO PASSO È SEMPLICE</div>
          <h2>Controllo <span>Gratuito</span></h2>
          <p className="section-intro">Inserisci i dati della prenotazione. Non servono diagnosi, referti o altri dati sanitari.</p>
          <div className="calculator-card">
            <div className="card-heading"><div><span className="step-number">01</span><div><h3>La tua prestazione</h3><p>Che cosa devi fare?</p></div></div><span className="required-note">CAMPI OBBLIGATORI *</span></div>
            <div className="form-grid">
              <label className="field"><span>Tipo di prestazione *</span><select value={service} onChange={e => { setService(e.target.value as Service); setCalculated(false); }}><option value="visita">Visita specialistica</option><option value="esame">Esame diagnostico</option></select></label>
              <label className="field"><span>Nome della prestazione</span><input value={prestazione} onChange={e => setPrestazione(e.target.value)} placeholder="Es. visita oculistica, risonanza..." /></label>
              <label className="field"><span>Codice di priorità sulla ricetta *</span><select value={priority} onChange={e => { setPriority(e.target.value as Priority); setCalculated(false); }}><option value="U">U — Urgente (72 ore)</option><option value="B">B — Breve (10 giorni)</option><option value="D">D — Differibile ({service === "visita" ? "30" : "60"} giorni)</option><option value="P">P — Programmabile (120 giorni)</option></select><small>La priorità è indicata sulla ricetta SSN.</small></label>
              <label className="field"><span>Regione *</span><select value={region} onChange={e => setRegion(e.target.value)}><option>Piemonte</option><option>Lombardia</option><option>Lazio</option><option>Veneto</option><option>Emilia-Romagna</option><option>Toscana</option><option>Liguria</option><option>Altra regione</option></select></label>
              <label className="field"><span>Data della prescrizione *</span><input type="date" value={prescriptionDate} max={new Date().toISOString().slice(0,10)} onChange={e => { setPrescriptionDate(e.target.value); setCalculated(false); }} /></label>
              <label className="field"><span>Data in cui hai chiesto al CUP *</span><input type="date" value={requestDate} max={new Date().toISOString().slice(0,10)} onChange={e => { setRequestDate(e.target.value); setCalculated(false); }} /><small>Il conteggio dei tempi decorre, in generale, dalla richiesta di prenotazione: non confonderla con la data di emissione della ricetta.</small></label>
              <label className="field field-wide"><span>Prima data proposta dal CUP / struttura *</span><input type="date" value={offeredDate} min={requestDate || undefined} onChange={e => { setOfferedDate(e.target.value); setCalculated(false); }} /></label>
            </div>
            <div className="regional-warning"><span className="warning-icon">i</span><p><b>Attenzione: i piani regionali possono prevedere regole specifiche.</b> Il Piemonte, come le altre Regioni, disciplina modalità, ambiti territoriali e procedure del percorso di tutela. Questo controllo usa i riferimenti nazionali come primo orientamento: non sostituisce la verifica delle regole della tua ASL.</p></div>
            <button className="calculate-button" onClick={calculate} disabled={!prescriptionDate || !requestDate || !offeredDate}>Calcola i tempi di attesa <span>→</span></button>
            {calculated && !valid && <div className="result result-neutral" role="status">Controlla le date: la prescrizione non può essere successiva alla richiesta al CUP e la data proposta deve essere successiva o uguale alla richiesta di prenotazione.</div>}
            {calculated && valid && <div className={"result " + (exceeded ? "result-alert" : "result-ok")} role="status">
              <div className="result-top"><span className="result-symbol">{exceeded ? "!" : "✓"}</span><div><small>ESITO DEL CONTROLLO ORIENTATIVO</small><h3>{exceeded ? "La tua attesa supera il riferimento" : "La tua attesa rientra nei giorni di riferimento indicati."}</h3></div></div>
              <div className="result-stats"><div><b>{waitingDays}</b><span>giorni di attesa</span></div><div><b>{maxDays}</b><span>giorni di riferimento</span></div>{exceeded && <div><b>+{excessDays}</b><span>giorni oltre il riferimento</span></div>}</div>
              {exceeded ? <><p>La tua attesa supera il limite di riferimento di <b>{excessDays} {excessDays === 1 ? "giorno" : "giorni"}</b>: potresti avere diritto a chiedere l’attivazione del percorso di tutela per ottenere la prestazione secondo le modalità previste dalla tua Regione e dalla tua ASL, eventualmente al solo costo del ticket o in esenzione se spettante.</p><p className="result-caveat">Il risultato non certifica automaticamente il diritto: le classi si applicano in particolare al primo accesso e vanno verificati ambito di garanzia, regole regionali, data di contatto CUP e disponibilità effettivamente proposta.</p><a className="result-action" href="#richiesta">Prepara una bozza di richiesta <span>↓</span></a></> : <p>In base alle date inserite, l’attesa non supera il riferimento nazionale indicativo. Verifica comunque eventuali regole regionali o indicazioni specifiche riportate sulla prescrizione.</p>}
            </div>}
          </div>
        </div>
      </section>

      {calculated && valid && exceeded && <section className="request-section" id="richiesta">
        <div className="section-wrap">
          <div className="section-kicker">SECONDO PASSO · FACOLTATIVO</div><h2>Prepara la tua <span>richiesta</span></h2><p className="section-intro">Crea una bozza da controllare, completare e inviare all’ASL. Non viene inviata automaticamente.</p>
          <div className="request-card">
            <div className="privacy-alert"><span>🔒</span><p><b>Proteggi i tuoi dati.</b> In questa fase non inserire diagnosi, sintomi, referti, codici fiscali o altri dati clinici. I campi qui sotto servono solo a personalizzare la bozza e restano nel tuo browser.</p></div>
            <div className="form-grid">
              <label className="field"><span>Nome e cognome</span><input value={name} onChange={e => setName(e.target.value)} placeholder="Il tuo nome" /></label>
              <label className="field"><span>Comune / ASL di appartenenza</span><input value={cityAsl} onChange={e => setCityAsl(e.target.value)} placeholder="Es. Torino — ASL Città di Torino" /></label>
              <label className="field field-wide"><span>Struttura o CUP che ha proposto l’appuntamento</span><input value={provider} onChange={e => setProvider(e.target.value)} placeholder="Nome della struttura o CUP" /></label>
            </div>
            <button className="calculate-button" onClick={createDraft}>Genera la bozza della richiesta <span>→</span></button>
            {draft && <div className="draft-area"><div className="draft-heading"><b>Anteprima della richiesta</b><span>DA RILEGGERE E COMPLETARE</span></div><textarea value={draft} onChange={e => setDraft(e.target.value)} rows={18} aria-label="Bozza richiesta modificabile"/><div className="draft-actions"><button onClick={copyDraft} className="secondary-button">Copia testo</button><button onClick={downloadDraft} className="calculate-button small-button">Scarica la bozza ↓</button></div></div>}
            <div className="next-steps"><h3>Come inviarla</h3><ol><li><b>Verifica il canale corretto.</b> Consulta il sito ufficiale della tua ASL e cerca “tempi di attesa”, “percorso di tutela” o “URP”.</li><li><b>Inviala al recapito indicato.</b> Può essere PEC, e-mail istituzionale, modulo online o consegna allo sportello: cambia da ASL ad ASL.</li><li><b>Allega solo il necessario.</b> In genere prescrizione SSN e promemoria della prenotazione; segui sempre le istruzioni ufficiali locali.</li><li><b>Conserva la ricevuta</b> e chiedi un riscontro scritto.</li></ol><p>Non inviare la richiesta a indirizzi trovati su siti non ufficiali. Prima di procedere controlla la procedura della tua Azienda sanitaria.</p></div>
          </div>
        </div>
      </section>}

      <section className="how-section"><div className="section-wrap"><div className="section-kicker">COME FUNZIONA</div><h2>Tre passaggi. <span>Più chiarezza.</span></h2><div className="steps-grid"><article><b>01</b><h3>Inserisci i dati</h3><p>Tipo di prestazione, priorità e date della richiesta al CUP e dell’appuntamento.</p></article><article><b>02</b><h3>Leggi il risultato</h3><p>Confrontiamo l’attesa con i tempi nazionali di riferimento, con le dovute avvertenze.</p></article><article><b>03</b><h3>Prepara la richiesta</h3><p>Se il termine risulta superato, puoi creare una bozza da verificare con la tua ASL.</p></article></div></div></section>

      <section className="faq-section"><div className="section-wrap faq-layout"><div><div className="section-kicker">INFORMAZIONI IMPORTANTI</div><h2>Domande <span>frequenti</span></h2><p className="faq-side">Un aiuto per orientarti, non una promessa automatica di prestazione.</p></div><div className="faq-list">
        <details><summary>Ho superato il limite: ho automaticamente diritto a una visita privata gratuita?</summary><p>No. Il superamento del riferimento è un segnale per chiedere una verifica. Il percorso di tutela è disciplinato dalla normativa nazionale e attuato da Regioni e ASL; modalità, condizioni e strutture disponibili vanno confermate dall’Azienda sanitaria. Non significa poter scegliere liberamente qualsiasi struttura privata.</p></details>
        <details><summary>Questi tempi valgono per ogni visita e ogni esame?</summary><p>Le classi U, B, D e P si riferiscono alle prestazioni ambulatoriali di primo accesso. Per controlli successivi, prestazioni particolari o percorsi specifici possono valere regole diverse. Anche gli ambiti di garanzia e le procedure regionali incidono sull’applicazione concreta.</p></details>
        <details><summary>Perché chiedete la data in cui ho contattato il CUP?</summary><p>Perché il riferimento temporale, in generale, è collegato alla richiesta di prenotazione della prestazione. La data in cui il medico ha emesso la ricetta è un’informazione distinta e può essere rilevante per la validità della prescrizione.</p></details>
        <details><summary>Nei Tempi invia la richiesta al posto mio?</summary><p>No. Questa versione prepara una bozza modificabile e scaricabile. Sei tu a verificare il canale ufficiale della tua ASL e a inviarla.</p></details>
        <details><summary>Il servizio offre consulenza medica o legale?</summary><p>No. Nei Tempi è uno strumento informativo e non fornisce consulenza medica o legale, non valuta l’appropriatezza clinica e non garantisce l’esito di una richiesta. In caso di urgenza clinica contatta i servizi sanitari appropriati.</p></details>
      </div></div></section>

      <footer className="footer"><div className="footer-inner"><a className="brand footer-brand" href="#"><span className="brand-mark">N</span><span>nei tempi<small>IL TUO TEMPO, IL TUO DIRITTO</small></span></a><p>Uno strumento gratuito per capire meglio i tempi di attesa del SSN.</p><div className="legal-links"><a href="https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1998-12-30;124" target="_blank" rel="noreferrer">D.Lgs. 124/1998</a><a href="https://www.normattiva.it/eli/id/2024/06/07/24G00093/CONSOLIDATED" target="_blank" rel="noreferrer">D.L. 73/2024</a><a href="https://www.salute.gov.it/" target="_blank" rel="noreferrer">Ministero della Salute</a></div><small className="disclaimer">Nei Tempi non è un servizio del SSN, non è consulenza medica o legale e non sostituisce le informazioni ufficiali della Regione o dell’ASL competente.</small></div></footer>
    </main>
  );
}
