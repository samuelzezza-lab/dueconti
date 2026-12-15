import type { Metadata } from "next";
import PriceWatchConsole from "@/components/price-watch-console";

export const metadata: Metadata = {
 title: "Monitora Prezzi | Portale Italia",
 description: "Monitora gratuitamente i prezzi di PC, informatica, arredamento, divani ed elettrodomestici. Storico e avvisi di ribasso.",
 alternates: { canonical: "/monitora-prezzi" },
};

export default function MonitoraPrezziPage(){
 return <>
  <section className="border-b border-slate-200 bg-white">
   <div className="wrap py-12 md:py-16">
    <p className="eyebrow">Portale Italia · Monitoraggio gratuito</p>
    <h1 className="mt-3 max-w-3xl text-3xl font-black tracking-tight text-slate-950 sm:text-5xl">Non inseguire i prezzi. <span className="text-blue-700">Tienili sotto controllo.</span></h1>
    <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600">Segui PC, componenti, smartphone, arredamento e divani. Registriamo i prezzi effettivamente osservati e ti avvisiamo quando raggiungono il tuo obiettivo o scendono della percentuale scelta.</p>
   </div>
  </section>
  <section className="wrap py-10 md:py-14"><div className="mx-auto max-w-3xl"><PriceWatchConsole/><p className="mt-6 text-xs leading-5 text-slate-500">Le offerte dipendono dai feed e dalle API autorizzate. Nessun prezzo viene inventato. Il grafico mostra solo le rilevazioni effettuate da Portale Italia e non certifica il minimo storico assoluto.</p></div></section>
 </>;
}
