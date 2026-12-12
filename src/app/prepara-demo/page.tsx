export const metadata = {
  title: "Preparati al tuo appuntamento | Flusso",
  robots: { index: false, follow: false },
};

export default function PreparationDemoPage() {
  return (
    <main style={{minHeight:"100vh",background:"#f3f7fa",padding:"36px 18px",fontFamily:"Arial,sans-serif",color:"#183247"}}>
      <div style={{maxWidth:620,margin:"0 auto"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,fontWeight:800,fontSize:21,marginBottom:34}}>
          <span style={{width:36,height:36,borderRadius:11,background:"#176ba8",color:"#fff",display:"grid",placeItems:"center"}}>↗</span>
          flusso<span style={{color:"#247bb2"}}>.</span>
        </div>
        <section style={{background:"#fff",border:"1px solid #e3ebf0",borderRadius:18,padding:26,boxShadow:"0 12px 35px rgba(27,65,91,.05)"}}>
          <div style={{fontSize:10,fontWeight:800,letterSpacing:1.2,color:"#247bb2"}}>PAGINA DI PREPARAZIONE · DEMO</div>
          <h1 style={{fontSize:30,letterSpacing:-1,margin:"12px 0 8px"}}>Prima di venire</h1>
          <p style={{fontSize:13,lineHeight:1.7,color:"#748696",marginTop:0}}>Questa è una pagina dimostrativa del servizio QR Pre-Appuntamento. Le istruzioni effettive vengono definite e approvate dall'attività presso cui hai prenotato.</p>
          <div style={{background:"#f5f9fc",borderRadius:12,padding:17,marginTop:22}}>
            <div style={{fontSize:10,color:"#8496a5",fontWeight:800,letterSpacing:.7}}>ESEMPIO DI APPUNTAMENTO</div>
            <div style={{fontSize:17,fontWeight:800,marginTop:6}}>Appuntamento dimostrativo</div>
            <div style={{fontSize:12,color:"#718697",marginTop:5}}>Data e orario saranno indicati nella conferma dell'attività.</div>
          </div>
          <h2 style={{fontSize:16,margin:"25px 0 13px"}}>Checklist di esempio</h2>
          {["Documento d'identità, se richiesto","Tessera sanitaria, se pertinente","Documentazione relativa al servizio, se disponibile","Eventuali indicazioni ricevute direttamente dall'attività"].map((item,i)=>(
            <div key={i} style={{display:"flex",gap:11,alignItems:"flex-start",padding:"12px 0",borderBottom:"1px solid #edf1f4",fontSize:13,lineHeight:1.5}}>
              <span style={{width:20,height:20,border:"1px solid #cbd9e2",borderRadius:6,flex:"none"}}/>
              {item}
            </div>
          ))}
          <div style={{background:"#fff8eb",border:"1px solid #f0e2c9",color:"#806333",padding:14,borderRadius:10,fontSize:11,lineHeight:1.65,marginTop:20}}>
            <b>Attenzione</b><br/>Questa pagina non sostituisce le istruzioni dell'attività. Non effettuare preparazioni cliniche, sospensioni di farmaci o pagamenti sulla base di questa demo.
          </div>
          <p style={{fontSize:10,color:"#91a0ac",lineHeight:1.6,marginBottom:0}}>Pagina pubblica dimostrativa. Non contiene dati personali e non è collegata a una prenotazione reale.</p>
        </section>
      </div>
    </main>
  );
}
