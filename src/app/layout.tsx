import "./globals.css";
import "./rimborso24.css";
import type { Metadata } from "next";
export const metadata:Metadata={metadataBase:new URL("https://prezzospesa.it"),title:{default:"Rimborso24 — Rimborsi e appuntamenti",template:"%s | Rimborso24"},description:"Strumenti informativi per capire i propri diritti, preparare reclami e organizzare richieste di appuntamento con operatori e strutture in Italia.",applicationName:"Rimborso24",robots:{index:true,follow:true},openGraph:{type:"website",locale:"it_IT",url:"https://prezzospesa.it",siteName:"Rimborso24",title:"Rimborso24 — Rimborsi e appuntamenti",description:"Prepara richieste chiare, verifica le regole e raggiungi i canali ufficiali."}};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="it"><body>{children}</body></html>;}
