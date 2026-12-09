import SearchPrestazioni from "@/components/SearchPrestazioni";
import LatestUpdates from "@/components/LatestUpdates";

const sections = [
  ["01","Sanità","Ospedali, cliniche, visite, esami e tempi d'attesa."],
  ["02","Dentisti","Igiene, cure, impianti, ortodonzia e preventivi."],
  ["03","Veterinari","Visite, vaccini, esami, interventi e urgenze."],
  ["04","Auto","Revisioni, tagliandi, riparazioni e pneumatici."],
  ["05","Casa","Idraulici, elettricisti, caldaie e manutenzione."],
  ["06","Luce e gas","Tariffe, costi effettivi e condizioni contrattuali."],
];

export default function Home() {
  return <>
    <section className="border-b border-slate-200 bg-white">
      <div className="wrap grid gap-12 py-16 md:grid-cols-[1.15fr_.85fr] md:items-center md:py-24">
        <div>
          <p className="eyebrow">Dati verificabili, servizi più chiari</p>
          <h1 className="mt-5 max-w-3xl text-4xl font-black leading-[1.08] tracking-[-.045em] text-slate-900 sm:text-5xl md:text-[58px]">Confronta i servizi. <span className="text-blue-700">Scegli con più informazioni.</span></h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">Prezzi, condizioni, disponibilità e qualità delle fonti: tutto in un unico punto, senza confondere stime e dati confermati.</p>
          <div className="mt-8 flex flex-wrap gap-3"><a href="/radar" className="primary inline-flex items-center gap-3">Apri Radar Italia →</a><a href="/confronto" className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold">Confronta la sanità</a></div>
          <p className="mt-5 text-xs text-slate-500">Gratuito · Pubblicità non invasiva · Fonti e aggiornamenti dichiarati</p>
        </div>
        <div className="panel p-6 md:p-8">
          <p className="eyebrow">Il metodo Radar</p>
          <div className="mt-7 space-y-6">{[["01","Fonte identificata","Sai da quale ente o operatore arriva il dato."],["02","Data di aggiornamento","Vedi quando il prezzo o la disponibilità sono stati rilevati."],["03","Confronto corretto","Confrontiamo solo servizi con caratteristiche compatibili."]].map((x)=><div key={x[0]} className="flex gap-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-sm font-extrabold text-blue-700">{x[0]}</span><div><h2 className="font-bold">{x[1]}</h2><p className="mt-1 text-sm leading-6 text-slate-500">{x[2]}</p></div></div>)}</div>
          <div className="mt-7 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600"><b className="text-slate-900">La regola fondamentale</b><br/>Un dato mancante non diventa zero. Una stima non diventa un prezzo verificato.</div>
        </div>
      </div>
    </section>
    <section className="wrap pt-10">
      <div className="rounded-2xl border border-blue-100 bg-blue-50 p-6 md:flex md:items-center md:justify-between md:gap-6">
        <div><p className="eyebrow">Radar automatico</p><h2 className="mt-2 text-xl font-extrabold text-slate-900">Non cercare ogni giorno: fai controllare al Radar.</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Imposta il servizio e la zona. Ricevi un avviso quando una fonte autorizzata registra un ribasso o una nuova disponibilità.</p></div>
        <a href="/radar" className="mt-4 inline-flex min-h-12 shrink-0 items-center rounded-xl bg-blue-700 px-5 font-bold text-white md:mt-0">Attiva il Radar →</a>
      </div>
      <div className="mt-8"><SearchPrestazioni/></div>
    </section>
    <section id="categorie" className="wrap py-16">
      <p className="eyebrow">Le sei categorie principali</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight">Sei aree, curate una per una</h2>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{sections.map((x)=><a key={x[0]} href={`/categorie/${({Sanità:"sanita",Dentisti:"dentisti",Veterinari:"veterinari",Auto:"auto",Casa:"casa","Luce e gas":"energia"} as Record<string,string>)[x[1]]}`} className="panel group p-6 transition hover:-translate-y-0.5 hover:border-blue-200"><span className="text-xs font-black tracking-widest text-slate-400">{x[0]}</span><h3 className="mt-5 text-xl font-extrabold group-hover:text-blue-700">{x[1]}</h3><p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">{x[2]}</p><p className="mt-5 text-sm font-bold text-blue-700">Esplora la categoria →</p></a>)}</div>
    </section>
    <LatestUpdates/>
    <section className="wrap pb-16"><div className="rounded-2xl bg-slate-900 px-6 py-9 text-white md:flex md:items-center md:justify-between md:px-10"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-blue-200">Sanità</p><h2 className="mt-3 text-2xl font-extrabold">Confronta i tempi della sanità pubblica</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">Consulta il confronto tra prestazioni e indicatori, con limiti e fonti sempre dichiarati.</p></div><a href="/confronto" className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-white px-5 font-bold text-slate-900 md:mt-0">Vai al confronto →</a></div></section>
  </>;
}
