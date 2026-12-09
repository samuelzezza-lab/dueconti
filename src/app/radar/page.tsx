import RadarConsole from "@/components/radar-console";

export const metadata = {
  title: "Radar automatico — monitora prezzi e disponibilità",
  description: "Imposta un obiettivo e ricevi avvisi quando cambiano prezzi o disponibilità sanitarie verificate.",
};

type Service = { id: string; nome: string; numero_operatori: number; numero_prezzi: number };

async function getServices(): Promise<Service[]> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!base || !key) return [];
  try {
    const response = await fetch(
      `${base}/rest/v1/v_radar_servizi_disponibili?categoria=eq.sanita&select=id,nome,numero_operatori,numero_prezzi&order=nome.asc`,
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
          <p className="eyebrow">Radar Italia · Monitoraggio automatico</p>
          <h1 className="mt-3 max-w-3xl text-3xl font-black tracking-tight text-slate-900 sm:text-5xl">Non controllare ogni giorno. <span className="text-blue-700">Ci pensa il Radar.</span></h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600">Imposta la prestazione che cerchi, il prezzo che vuoi pagare e la data entro cui ti serve. Il sistema registra le variazioni verificate e prepara gli avvisi.</p>
          <div className="mt-7 grid max-w-3xl gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4"><strong className="block text-sm text-slate-900">Prezzi</strong><span className="mt-1 block text-xs leading-5 text-slate-500">Ribassi e soglie che hai impostato.</span></div>
            <div className="rounded-xl bg-slate-50 p-4"><strong className="block text-sm text-slate-900">Disponibilità</strong><span className="mt-1 block text-xs leading-5 text-slate-500">Nuovi appuntamenti e anticipi pubblicati.</span></div>
            <div className="rounded-xl bg-slate-50 p-4"><strong className="block text-sm text-slate-900">Fonti</strong><span className="mt-1 block text-xs leading-5 text-slate-500">Data, provenienza e stato di verifica.</span></div>
          </div>
        </div>
      </section>
      <section className="wrap py-10 md:py-14">
        <div className="mx-auto max-w-3xl">
          <RadarConsole services={services} />
          <p className="mt-6 text-xs leading-5 text-slate-500">Il Radar non effettua prenotazioni al posto tuo e non accede ad agende riservate. Gli avvisi dipendono dalla disponibilità di fonti pubbliche, feed o collegamenti autorizzati. Un dato stimato non viene presentato come appuntamento confermato.</p>
        </div>
      </section>
    </>
  );
}
