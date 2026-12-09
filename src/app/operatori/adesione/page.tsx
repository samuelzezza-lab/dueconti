import OperatorOnboardingForm from "@/components/operator-onboarding-form";

export const metadata = {
  title: "Per gli operatori — Collabora con Radar Italia",
  description: "Invia la candidatura della tua attività per pubblicare servizi, listini e disponibilità verificabili su Radar Italia.",
};

export default function OperatoriPage() {
  return <div className="wrap max-w-5xl py-10 md:py-14">
    <nav className="text-sm text-slate-500"><a className="underline" href="/">Home</a> / Per gli operatori</nav>
    <section className="mt-6 grid gap-8 md:grid-cols-[.8fr_1.2fr] md:items-start">
      <div>
        <p className="eyebrow">Rete nazionale di operatori</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight md:text-5xl">Porta la tua attività su Radar Italia.</h1>
        <p className="mt-5 text-base leading-7 text-slate-600">Stiamo costruendo un comparatore indipendente per aiutare le persone a capire prezzi, condizioni e disponibilità dei servizi. L'adesione è gratuita e non garantisce automaticamente la pubblicazione.</p>
        <div className="panel mt-7 space-y-5 p-5">
          <div><h2 className="font-extrabold">Come funziona</h2><ol className="mt-3 space-y-3 text-sm leading-6 text-slate-600"><li><b>1. Invii la candidatura.</b> Indica attività, zona e servizi offerti.</li><li><b>2. Verifichiamo l'attività.</b> Controlliamo identità professionale, sede e documenti.</li><li><b>3. Verifichiamo listini e diritti.</b> Pubblichiamo solo dati aggiornati e utilizzabili con autorizzazione.</li><li><b>4. Attiviamo la scheda.</b> Prezzi e disponibilità vengono mostrati separatamente e con la relativa fonte.</li></ol></div>
          <div className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600"><b className="text-slate-900">Nessun costo di adesione.</b><br/>Non vendiamo posizioni nei risultati e non trasformiamo una candidatura in una scheda verificata.</div>
        </div>
        <div className="mt-6 space-y-2 text-sm text-slate-600"><p><b>Accogliamo:</b> studi e cliniche, dentisti, ambulatori veterinari, officine, artigiani e installatori.</p><p><b>Per i listini:</b> puoi indicare un URL pubblico, un feed autorizzato o chiedere un contatto per concordare un formato di importazione.</p></div>
      </div>
      <div className="panel p-5 md:p-7">
        <h2 className="text-2xl font-extrabold">Candidatura gratuita</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">I campi contrassegnati con * sono obbligatori. Non inserire dati sanitari o informazioni personali dei clienti.</p>
        <div className="mt-6"><OperatorOnboardingForm /></div>
      </div>
    </section>
  </div>;
}
