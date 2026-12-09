export const dynamic = "force-dynamic";
const privacyReady = Boolean(
  process.env.OPERATOR_PRIVACY_CONTROLLER &&
  process.env.OPERATOR_PRIVACY_CONTACT &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(process.env.OPERATOR_PRIVACY_CONTACT) &&
  Number.isInteger(Number(process.env.OPERATOR_PRIVACY_RETENTION_MONTHS)) &&
  Number(process.env.OPERATOR_PRIVACY_RETENTION_MONTHS) >= 1 &&
  Number(process.env.OPERATOR_PRIVACY_RETENTION_MONTHS) <= 60
);
export const metadata = {
  title: "Informativa privacy",
  description: "Informazioni sul trattamento dei dati, sulle candidature degli operatori e sui diritti delle persone che utilizzano il servizio.",
  robots: { index: privacyReady, follow: true },
};

export default function PrivacyPage() {
  const controller=process.env.OPERATOR_PRIVACY_CONTROLLER;
  const contact=process.env.OPERATOR_PRIVACY_CONTACT;
  const retention=Number(process.env.OPERATOR_PRIVACY_RETENTION_MONTHS||"");
  const ready=Boolean(controller&&contact&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)&&Number.isInteger(retention)&&retention>=1&&retention<=60);
  return <div className="wrap max-w-4xl py-14">
    <p className="eyebrow">Trasparenza</p><h1 className="mt-3 text-4xl font-black">Informativa privacy</h1>
    {!ready ? <div className="panel mt-8 p-6"><h2 className="font-extrabold">Informativa in completamento</h2><p className="mt-3 text-sm leading-6 text-slate-600">La raccolta delle candidature operatori è disattivata finché non vengono configurati i dati del titolare del trattamento, il recapito privacy e il periodo di conservazione. Nessun dato personale viene raccolto dal modulo in questa fase.</p></div> : <div className="panel mt-8 space-y-5 p-6 text-sm leading-7 text-slate-600">
      <section><h2 className="font-extrabold text-slate-900">Titolare del trattamento</h2><p className="mt-2">{controller}. Per esercitare i diritti privacy: <a className="font-bold text-blue-700 underline" href={"mailto:"+contact}>{contact}</a>.</p></section>
      <section><h2 className="font-extrabold text-slate-900">Dati trattati e finalità</h2><p className="mt-2">Il modulo di adesione raccoglie dati identificativi dell'attività, dati del referente, recapiti professionali, sede, descrizione dei servizi, collegamenti a listini/feed e dichiarazioni relative alla titolarità e ai diritti di riutilizzo. I dati sono utilizzati esclusivamente per ricevere, verificare e gestire la candidatura, contattare il referente e valutare l'eventuale pubblicazione di informazioni autorizzate.</p></section>
      <section><h2 className="font-extrabold text-slate-900">Base giuridica e conferimento</h2><p className="mt-2">Il trattamento è effettuato per dare seguito alla richiesta dell'interessato e svolgere attività precontrattuali richieste, oltre che per documentare le autorizzazioni dichiarate. I campi obbligatori sono necessari per gestire la candidatura; in loro assenza la richiesta non può essere valutata.</p></section>
      <section><h2 className="font-extrabold text-slate-900">Conservazione</h2><p className="mt-2">Le candidature e i relativi recapiti sono conservati per il periodo indicato dal titolare, pari a {retention} mesi dalla chiusura della richiesta, salvo obblighi di legge o necessità di tutela dei diritti.</p></section>
      <section><h2 className="font-extrabold text-slate-900">Destinatari e pubblicazione</h2><p className="mt-2">I dati sono accessibili solo al personale autorizzato e ai fornitori tecnici che supportano hosting e database, secondo i rispettivi ruoli. Le candidature non sono pubbliche. Solo i dati dell'attività e i prezzi per i quali siano stati verificati fonte e diritti di riutilizzo potranno essere pubblicati separatamente; i recapiti personali del referente non vengono mostrati.</p></section>
      <section><h2 className="font-extrabold text-slate-900">Diritti</h2><p className="mt-2">È possibile chiedere accesso, rettifica, cancellazione, limitazione o opposizione nei casi previsti dal GDPR scrivendo a <a className="font-bold text-blue-700 underline" href={"mailto:"+contact}>{contact}</a>. Resta salvo il diritto di proporre reclamo al Garante per la protezione dei dati personali.</p></section>
    </div>}
  </div>;
}
