import type {Metadata} from "next";
import SearchPrestazioni from "@/components/SearchPrestazioni";
import StruttureConfronto from "@/components/StruttureConfronto";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Prezzi e strutture sanitarie — Radar Italia",description:"Confronta prezzi pubblici verificati di strutture sanitarie.",robots:{index:false,follow:true}};
export default async function PrezziPage({searchParams}:{searchParams:Promise<{prestazione?:string;comune?:string}>}){
 const params=await searchParams;
 return <main className="wrap py-10 md:py-14"><p className="eyebrow">Sanità · Prezzi privati e ALPI</p><h1 className="mt-3 text-3xl font-black">Prezzi e strutture sanitarie</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">Sono pubblicati solo prezzi verificati e approvati. Nessun dato mancante viene sostituito con una stima. Le strutture sponsorizzate sono etichettate separatamente e non vengono promosse nell'ordinamento naturale.</p><div className="mt-7"><SearchPrestazioni initialQuery={params.prestazione||""} comune={params.comune||"Torino"}/></div>{params.prestazione?<StruttureConfronto prestazioneSlug={params.prestazione} comuneIniziale={params.comune||"Torino"}/>:<p className="mt-6 rounded-xl bg-slate-50 p-5 text-sm text-slate-600">Cerca una prestazione per visualizzare prezzi e strutture disponibili nel Comune selezionato.</p>}</main>
}
