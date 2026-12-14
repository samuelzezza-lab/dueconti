import RadarConsole from "@/components/radar-console";

import type { Metadata } from "next";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ categoria?: string | string[] }> }): Promise<Metadata> {
  const { categoria } = await searchParams;
  const hasCategoryFilter = Boolean(categoria);
  return {
    title: "Monitora prezzi e disponibilità",
    description: "Imposta un servizio e una zona: il Radar controlla fonti autorizzate e ti avvisa quando rileva variazioni verificabili.",
    alternates: { canonical: "/radar" },
    ...(hasCategoryFilter ? { robots: { index: false, follow: true } } : { robots: { index: true, follow: true } }),
  };
}

type Service = { id: string; nome: string; categoria: string; numero_operatori: number; numero_prezzi: number };

async function getServices(): Promise<Service[]> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_OPERATOR_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_OPERATOR_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) return [];
  try {
    const response = await fetch(
      `${base}/rest/v1/v_radar_servizi_disponibili?categoria=in.(sanita,dentisti,veterinari,auto,casa,energia)&select=id,nome,categoria,numero_operatori,numero_prezzi&order=nome.asc`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` }, next: { revalidate: 900 } },
    );
    if (!response.ok) return [];
    return await response.json() as Service[];
  } catch { return []; }
}

export default async function RadarPage() {
  const services = await getServices();
  return (
    <>
      <section className="border-b border-slate-200 bg-white">
        <div className="wrap py-12 md:py-16">
          <p className="eyebrow">Radar Italia · Sei categorie, un solo strumento</p>
          <h1 className="mt-3 max-w-3xl text-3xl font-black tracking-tight text-slate-900 sm:text-5xl">Non controllare ogni giorno. <span className="text-blue-700">Ci pensa il Radar.</span></h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600">Confronta servizi e monitora ribassi o nuove disponibilità nelle sei aree principali. Ogni informazione deve avere una fonte, una data e uno stato di verifica.</p>
          <div className="mt-7 grid max-w-4xl gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {["Sanità","Dentisti","Veterinari","Auto","Casa","Luce e gas"].map((name) => <div key={name} className="rounded-xl bg-slate-50 p-4"><strong className="block text-sm text-slate-900">{name}</strong><span className="mt-1 block text-xs leading-5 text-slate-500">Prezzi comparabili, operatori e disponibilità verificati.</span></div>)}
          </div>
        </div>
      </section>
      <section className="wrap py-10 md:py-14">
        <div className="mx-auto max-w-3xl">
          <RadarConsole services={services} />
          <p className="mt-6 text-xs leading-5 text-slate-500">Il Radar non effettua prenotazioni al posto tuo e non accede ad agende riservate. Gli avvisi dipendono da fonti pubbliche, feed o collegamenti autorizzati. Un dato stimato non viene presentato come prezzo o appuntamento confermato.</p>
        </div>
      </section>
    </>
  );
}
