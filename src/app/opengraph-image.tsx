import {ImageResponse} from "next/og";
export const runtime="edge";
export const alt="Radar Italia — Dati pubblici, spiegati bene";
export const size={width:1080,height:1350};
export const contentType="image/png";
export default function OpenGraphImage(){return new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"space-between",padding:88,background:"#f5f8fa",color:"#172b3a",fontFamily:"Arial"}}><div style={{fontSize:42,fontWeight:800,color:"#0f766e"}}>RADAR ITALIA</div><div style={{display:"flex",flexDirection:"column",gap:28}}><div style={{fontSize:94,fontWeight:900,lineHeight:1.04}}>Capire i servizi italiani.</div><div style={{fontSize:48,color:"#1d4ed8",fontWeight:700}}>Senza perdersi nei numeri.</div><div style={{fontSize:30,color:"#526575",lineHeight:1.4}}>Tempi, costi e indicatori territoriali da fonti documentate.</div></div><div style={{fontSize:28,color:"#526575"}}>Fonti · Periodi · Limiti espliciti</div></div>,size);}
