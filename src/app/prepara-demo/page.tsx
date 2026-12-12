import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Preparati al tuo appuntamento | Flusso",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<{ attivita?: string; settore?: string; servizio?: string; durata?: string; orari?: string; preparazione?: string; elementi?: string }>;
};

function safe(value: string | undefined, fallback: string, max = 100): string {
  const clean = (value ?? "").replace(/[<>]/g, "").trim().slice(0, max);
  return clean || fallback;
}

export default async function PreparationDemoPage({ searchParams }: Props) {
  const params = await searchParams;
  const business = safe(params.attivita, "Attività dimostrativa");
  const sector = safe(params.settore, "Servizio professionale");
  const service = safe(params.servizio, "Appuntamento");
  const duration = safe(params.durata, "—", 4);
  const hours = safe(params.orari, "Secondo conferma dell'attività", 80);
  const preparation = safe(params.preparazione, "Contatta l'attività per ricevere le istruzioni approvate.", 500);
  const checklist = (params.elementi ?? "").split("|").map(x => safe(x, "", 120)).filter(Boolean).slice(0, 12);

  return (
    <main style={{minHeight:"100vh",background:"#f3f7fa",padding:"36px 18px",fontFamily:"Arial,sans-serif",color:"#183247"}}>
      <div style={{maxWidth:680,margin:"0 auto"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,fontWeight:800,fontSize:21,marginBottom:28}}>
          <span style={{width:36,height:36,borderRadius:11,background:"#176ba8",color:"#fff",display:"grid",placeItems:"center"}}>↗</span>
          flusso<span style={{color:"#247bb2"}}>.</span>
        </div>
        <section style={{background:"#fff",border:"1px solid #e3ebf0",borderRadius:18,padding:26,boxShadow:"0 12px 35px rgba(27,65,91,.05)"}}>
          <div style={{fontSize:10,fontWeight:800,letterSpacing:1.2,color:"#247bb2"}}>PROMEMORIA APPUNTAMENTO · DEMO</div>
          <h1 style={{fontSize:30,letterSpacing:-1,margin:"12px 0 8px"}}>Preparati al tuo appuntamento</h1>
          <p style={{fontSize:13,lineHeight:1.7,color:"#748696",marginTop:0}}>Questa pagina riepiloga le informazioni condivise dall'attività. Verifica sempre eventuali istruzioni definitive direttamente con il professionista.</p>
          <div style={{background:"#f5f9fc",borderRadius:12,padding:17,marginTop:22}}>
            <div style={{fontSize:10,color:"#8496a5",fontWeight:800,letterSpacing:.7}}>LA TUA ATTIVITÀ</div>
            <div style={{fontSize:19,fontWeight:800,marginTop:6}}>{business}</div>
            <div style={{fontSize:12,color:"#718697",marginTop:5}}>{sector}</div>
            <div style={{height:1,background:"#e5edf2",margin:"14px 0"}} />
            <div style={{fontSize:10,color:"#8496a5",fontWeight:800,letterSpacing:.7}}>SERVIZIO RICHIESTO</div>
            <div style={{fontSize:16,fontWeight:800,marginTop:6}}>{service}</div>
            <div style={{fontSize:12,color:"#718697",marginTop:5}}>Durata indicativa: {duration} minuti</div>
          </div>
          <h2 style={{fontSize:16,margin:"25px 0 13px"}}>Prima del servizio</h2>
          <div style={{background:"#f5f9fc",borderRadius:11,padding:15,marginBottom:12,fontSize:13,lineHeight:1.7,color:"#526d80"}}>{preparation}</div>
          {checklist.length > 0 ? checklist.map((item, index) => (
            <div key={index} style={{display:"flex",gap:11,alignItems:"flex-start",padding:"12px 0",borderBottom:"1px solid #edf1f4",fontSize:13,lineHeight:1.5}}>
              <span style={{width:20,height:20,border:"1px solid #cbd9e2",borderRadius:6,flex:"none"}}/>
              {item}
            </div>
          )) : <p style={{fontSize:12,color:"#718697"}}>L'attività non ha selezionato voci specifiche nella checklist dimostrativa. Contattala per verificare cosa portare.</p>}
          <div style={{display:"flex",gap:11,alignItems:"flex-start",padding:"12px 0",fontSize:13,lineHeight:1.5}}>
            <span style={{width:20,height:20,border:"1px solid #cbd9e2",borderRadius:6,flex:"none"}}/>
            Per modificare la richiesta o l'appuntamento, contatta direttamente l'attività.
          </div>
          <div style={{background:"#f5f9fc",borderRadius:12,padding:16,marginTop:20}}>
            <div style={{fontSize:10,color:"#8496a5",fontWeight:800,letterSpacing:.7}}>ORARI DELL'ATTIVITÀ</div>
            <div style={{fontSize:13,fontWeight:700,marginTop:6}}>{hours}</div>
          </div>
          <div style={{background:"#fff8eb",border:"1px solid #f0e2c9",color:"#806333",padding:14,borderRadius:10,fontSize:11,lineHeight:1.65,marginTop:20}}>
            <b>Importante</b><br/>Questa è una dimostrazione: non conferma una prenotazione e non contiene istruzioni cliniche o amministrative ufficiali. Eventuali preparazioni, documenti obbligatori, ticket o imposte devono essere verificati e approvati dall'attività.
          </div>
          <p style={{fontSize:10,color:"#91a0ac",lineHeight:1.6,marginBottom:0}}>Pagina dimostrativa: il QR non contiene nome, numero di telefono o altri dati personali e non è collegato a un appuntamento reale.</p>
        </section>
      </div>
    </main>
  );
}
