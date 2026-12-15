import "./globals.css";
import "./rimborso24.css";
import "./portale-italia.css";
import "./portale-dashboard.css";
import type { Metadata } from "next";
export const metadata:Metadata={metadataBase:new URL("https://prezzospesa.it"),title:"",description:"",robots:{index:false,follow:false}};
export default function RootLayout(){return <html lang="it"><body style={{margin:0,background:"#fff"}}><main aria-label="Pagina vuota" style={{position:"fixed",inset:0,background:"#fff",width:"100vw",height:"100dvh",margin:0,padding:0}} /></body></html>;}
