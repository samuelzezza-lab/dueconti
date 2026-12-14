import "./globals.css";
import "./rimborso24.css";
import "./portale-italia.css";
import type { Metadata } from "next";
export const metadata:Metadata={metadataBase:new URL("https://prezzospesa.it"),title:{default:"Portale Italia — Servizi gratuiti per la vita di tutti i giorni",template:"%s | Portale Italia"},description:"Un portale gratuito per gli italiani: rimborsi e reclami, ricerca di appuntamenti, monitoraggio dei prezzi e offerte della spesa.",applicationName:"Portale Italia",robots:{index:true,follow:true},openGraph:{type:"website",locale:"it_IT",url:"https://prezzospesa.it",siteName:"Portale Italia",title:"Portale Italia — Un aiuto gratuito, ogni giorno",description:"Rimborsi, appuntamenti, monitoraggio prezzi e offerte della spesa. Tutto in un unico posto, gratis."},twitter:{card:"summary_large_image",title:"Portale Italia — Un aiuto gratuito, ogni giorno",description:"Rimborsi, prenotazioni, monitoraggio prezzi e offerte spesa."}};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="it"><body>{children}</body></html>;}
