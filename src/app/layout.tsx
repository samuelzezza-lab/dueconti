import "./globals.css";
import "./rimborso24.css";
import "./portale-italia.css";
import "./portale-dashboard.css";
import type { Metadata } from "next";
export const metadata:Metadata={metadataBase:new URL("https://prezzospesa.it"),title:{default:"Portale Italia — Il tuo assistente digitale",template:"%s | Portale Italia"},description:"Portale Italia: un assistente digitale per prenotazioni, assistenza sanitaria, rimborsi e pratiche quotidiane.",applicationName:"Portale Italia",alternates:{canonical:"/"},manifest:"/manifest.webmanifest",icons:{icon:"/icon.svg",shortcut:"/icon.svg",apple:"/icon.svg"},appleWebApp:{capable:true,statusBarStyle:"default",title:"Portale Italia"},robots:{index:true,follow:true},openGraph:{type:"website",locale:"it_IT",url:"https://prezzospesa.it",siteName:"Portale Italia",title:"Portale Italia — Il tuo assistente digitale",description:"Un assistente digitale per prenotazioni, assistenza sanitaria, rimborsi e pratiche quotidiane."},twitter:{card:"summary_large_image",title:"Portale Italia — Il tuo assistente digitale",description:"Prenotazioni, sanità, rimborsi e pratiche quotidiane."}};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="it"><body>{children}</body></html>;}
