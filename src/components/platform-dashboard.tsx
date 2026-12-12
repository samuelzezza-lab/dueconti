"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";

type Lead = { id:number; name:string; phone:string; service:string; channel:string; status:"Nuova"|"In gestione"|"Confermata"; priority:"Alta"|"Normale"; time:string; note:string };
type Appointment = { id:number; name:string; service:string; date:string; time:string; duration:number };
const initialLeads:Lead[] = [
 {id:1,name:"Giulia Bianchi",phone:"••• ••• 4821",service:"Prima visita",channel:"Telefonata persa",status:"Nuova",priority:"Alta",time:"Oggi, 11:42",note:"Ha chiesto disponibilità per una prima visita."},
 {id:2,name:"Marco Ferri",phone:"••• ••• 1937",service:"Controllo",channel:"Fuori orario",status:"In gestione",priority:"Normale",time:"Oggi, 10:18",note:"Preferisce essere richiamato nel pomeriggio."},
 {id:3,name:"Elena Romano",phone:"••• ••• 7750",service:"Igiene dentale",channel:"WhatsApp",status:"Confermata",priority:"Normale",time:"Ieri, 17:26",note:"Richiesta confermata dalla segreteria."},
];
const initialAppointments:Appointment[]=[
 {id:1,name:"Laura Bianchi",service:"Prima visita",date:"2026-12-14",time:"09:30",duration:45},
 {id:2,name:"Paolo Greco",service:"Igiene dentale",date:"2026-12-14",time:"11:00",duration:45},
 {id:3,name:"Sara Conti",service:"Controllo",date:"2026-12-15",time:"15:30",duration:30},
];
const serviceCatalog:Record<string,{name:string;duration:number;prep:string}[]> = {
 "Studio dentistico":[
  {name:"Prima visita",duration:45,prep:"Portare documento d'identità, tessera sanitaria ed eventuali esami precedenti pertinenti."},
  {name:"Igiene dentale",duration:45,prep:"Portare documento d'identità e tessera sanitaria. Segnalare allo studio eventuali esigenze organizzative."},
  {name:"Controllo",duration:30,prep:"Portare la documentazione relativa alla visita precedente, se disponibile."},
 ],
 "Termoidraulico":[
  {name:"Sopralluogo",duration:60,prep:"Condividere indirizzo completo, fotografie del problema e indicazioni per accedere all'immobile."},
  {name:"Manutenzione caldaia",duration:60,prep:"Tenere disponibili libretto impianto e documentazione tecnica, se presenti. Garantire accesso all'apparecchio."},
  {name:"Riparazione urgente",duration:90,prep:"Indicare la posizione del guasto, eventuali rischi visibili e un recapito raggiungibile."},
 ],
 "Centro estetico":[
  {name:"Trattamento viso",duration:60,prep:"Arrivare qualche minuto prima e comunicare allo staff eventuali esigenze o sensibilità rilevanti."},
  {name:"Manicure",duration:45,prep:"Indicare il trattamento desiderato e mostrare eventuali immagini di riferimento."},
  {name:"Consulenza",duration:30,prep:"Portare eventuali riferimenti o preferenze da condividere con l'operatore."},
 ],
 "Studio legale":[
  {name:"Consulenza iniziale",duration:60,prep:"Portare contratti, comunicazioni e documenti pertinenti al tema del colloquio."},
  {name:"Revisione documenti",duration:45,prep:"Preparare la versione più recente dei documenti e l'elenco dei quesiti da discutere."},
  {name:"Incontro pratica",duration:45,prep:"Portare gli atti e le comunicazioni già ricevute, se pertinenti."},
 ],
 "Studio tecnico":[
  {name:"Sopralluogo",duration:60,prep:"Condividere indirizzo, planimetrie disponibili e fotografie dei locali."},
  {name:"Consulenza tecnica",duration:60,prep:"Preparare planimetrie, documenti catastali o elaborati già disponibili."},
  {name:"Verifica progetto",duration:45,prep:"Portare l'ultima versione degli elaborati e le eventuali osservazioni ricevute."},
 ],
 "Elettricista":[
  {name:"Sopralluogo impianto",duration:60,prep:"Condividere indirizzo, descrizione del problema e fotografie solo se sicuro farle."},
  {name:"Riparazione",duration:60,prep:"Descrivere il guasto. Non intervenire su impianti elettrici pericolosi; attendere il professionista."},
  {name:"Preventivo",duration:30,prep:"Preparare foto e informazioni dell'impianto, senza eseguire interventi autonomi."},
 ],
 "Parrucchiere / barbiere":[
  {name:"Taglio",duration:30,prep:"Indicare il servizio desiderato e, se utile, mostrare un'immagine di riferimento."},
  {name:"Colore",duration:90,prep:"Condividere il risultato desiderato e chiedere allo staff eventuali indicazioni preliminari."},
  {name:"Consulenza",duration:20,prep:"Preparare preferenze e immagini di riferimento."},
 ],
 "Commercialista":[
  {name:"Consulenza",duration:45,prep:"Preparare un elenco sintetico dei quesiti. Non inviare credenziali o documenti fiscali tramite link non protetti."},
  {name:"Appuntamento dichiarativo",duration:45,prep:"Lo studio comunicherà tramite canale protetto i documenti strettamente necessari."},
  {name:"Richiesta preventivo",duration:20,prep:"Descrivere il servizio richiesto senza condividere dati fiscali riservati in questa pagina demo."},
 ],
 "Officina / meccanico":[
  {name:"Diagnosi in officina",duration:60,prep:"Indicare marca e modello del veicolo e descrivere il problema. Non guidare se il veicolo non è sicuro."},
  {name:"Tagliando",duration:90,prep:"Portare il veicolo e, se disponibile, il libretto manutenzione."},
  {name:"Cambio gomme",duration:45,prep:"Indicare misura pneumatici e preferenza di data, se conosciute."},
 ],
 "Altra attività professionale":[
  {name:"Appuntamento",duration:30,prep:"L'attività confermerà l'appuntamento e comunicherà eventuali istruzioni specifiche."},
  {name:"Consulenza",duration:45,prep:"Prepara le domande da sottoporre al professionista. Non inviare documenti riservati tramite questa demo."},
  {name:"Sopralluogo / intervento",duration:60,prep:"Condividere indirizzo e una descrizione organizzativa della richiesta."},
  {name:"Richiesta preventivo",duration:30,prep:"Descrivere il servizio richiesto; il preventivo sarà valutato e confermato dal professionista."},
 ],
};

type PreparationTemplate = { items: string[]; instructions: string };
const preparationTemplates: Record<string, Record<string, PreparationTemplate>> = {
 "Studio dentistico": {
  "Prima visita": { items: ["Documento d'identità","Tessera sanitaria","Impegnativa, se prevista","Referti precedenti pertinenti"], instructions: "Portare documento d'identità, tessera sanitaria ed eventuali esami precedenti pertinenti. Verificare con lo studio se servono altri documenti." },
  "Igiene dentale": { items: ["Documento d'identità","Tessera sanitaria","Eventuali indicazioni già ricevute dallo studio"], instructions: "Portare i documenti indicati dallo studio e arrivare qualche minuto prima. Per dubbi sulla preparazione, contattare la segreteria." },
  "Controllo": { items: ["Documento d'identità","Tessera sanitaria","Documentazione della visita precedente, se disponibile"], instructions: "Portare la documentazione relativa alla visita precedente, se disponibile. Eventuali ulteriori indicazioni devono essere confermate dallo studio." }
 },
 "Termoidraulico": {
  "Sopralluogo": { items: ["Indirizzo completo dell'intervento","Fotografie del problema, se disponibili","Indicazioni per accedere all'immobile","Recapito della persona presente"], instructions: "Condividere indirizzo e indicazioni pratiche per raggiungere il luogo. Preparare fotografie solo se è possibile farlo in sicurezza." },
  "Manutenzione caldaia": { items: ["Libretto impianto, se disponibile","Documentazione tecnica disponibile","Accesso libero all'apparecchio"], instructions: "Tenere disponibili libretto e documentazione tecnica, se presenti, e assicurare l'accesso all'apparecchio." },
  "Riparazione urgente": { items: ["Indirizzo e posizione del guasto","Descrizione del problema","Fotografie solo se sicuro farle","Recapito raggiungibile"], instructions: "Descrivere il problema e indicare dove si trova. In presenza di un pericolo, allontanarsi e contattare i servizi competenti." }
 },
 "Elettricista": {
  "Sopralluogo impianto": { items: ["Indirizzo completo","Descrizione dell'impianto o del problema","Fotografie solo se sicuro farle","Indicazioni per l'accesso"], instructions: "Condividere indirizzo e descrizione del problema. Non intervenire su impianti o componenti elettrici: attendere il professionista." },
  "Riparazione": { items: ["Indirizzo dell'intervento","Descrizione del guasto","Recapito della persona presente"], instructions: "Descrivere il guasto e indicare l'indirizzo. Non effettuare prove o riparazioni autonome su impianti potenzialmente pericolosi." },
  "Preventivo": { items: ["Indirizzo o luogo dei lavori","Descrizione dell'intervento richiesto","Fotografie disponibili, se sicuro"], instructions: "Preparare una descrizione del lavoro richiesto e le informazioni utili per la valutazione. Il preventivo sarà confermato dal professionista." }
 },
 "Centro estetico": {
  "Trattamento viso": { items: ["Trattamento desiderato","Preferenze o risultato atteso","Eventuali immagini di riferimento","Indicazioni preliminari già ricevute dal centro"], instructions: "Condividere con l'operatore le preferenze e le eventuali indicazioni già ricevute dal centro. Per dubbi su preparazione o controindicazioni, chiedere direttamente al professionista." },
  "Manicure": { items: ["Stile o trattamento desiderato","Immagine di riferimento, se utile","Eventuali richieste organizzative"], instructions: "Indicare il risultato desiderato e mostrare eventuali immagini di riferimento. Eventuali istruzioni specifiche vengono fornite dal centro." },
  "Consulenza": { items: ["Obiettivo della consulenza","Preferenze o domande da discutere","Immagini di riferimento, se utili"], instructions: "Preparare le domande e le preferenze da condividere con l'operatore. Non sono necessarie informazioni non richieste dal centro." }
 },
 "Parrucchiere / barbiere": {
  "Taglio": { items: ["Stile desiderato","Immagine di riferimento, se utile","Preferenze da comunicare al parrucchiere"], instructions: "Indicare il servizio desiderato e, se utile, mostrare un'immagine di riferimento." },
  "Colore": { items: ["Risultato colore desiderato","Immagini di riferimento","Trattamenti precedenti da segnalare al professionista"], instructions: "Condividere il risultato desiderato e riferire al professionista eventuali trattamenti precedenti pertinenti. Le indicazioni tecniche vengono date dal salone." },
  "Consulenza": { items: ["Preferenze personali","Immagini di riferimento","Domande da sottoporre al professionista"], instructions: "Preparare preferenze e immagini di riferimento da discutere durante la consulenza." }
 },
 "Studio legale": {
  "Consulenza iniziale": { items: ["Documento d'identità, se richiesto","Contratti o comunicazioni pertinenti","Elenco dei quesiti da discutere"], instructions: "Portare solo i documenti pertinenti al tema del colloquio. Per documenti riservati, utilizzare il canale sicuro indicato dallo studio." },
  "Revisione documenti": { items: ["Versione più recente dei documenti","Eventuali allegati pertinenti","Elenco delle domande"], instructions: "Preparare la versione più recente dei documenti e l'elenco dei quesiti. Concordare con lo studio il canale per la trasmissione dei file." },
  "Incontro pratica": { items: ["Atti e comunicazioni ricevute","Documenti pertinenti alla pratica","Eventuali scadenze da segnalare"], instructions: "Portare gli atti e le comunicazioni già ricevute, se pertinenti. Le indicazioni sulla documentazione necessaria devono essere confermate dallo studio." }
 },
 "Studio tecnico": {
  "Sopralluogo": { items: ["Indirizzo completo","Planimetrie disponibili","Fotografie dei locali","Indicazioni per accedere all'immobile"], instructions: "Condividere indirizzo e informazioni logistiche. Portare planimetrie e fotografie già disponibili." },
  "Consulenza tecnica": { items: ["Planimetrie disponibili","Documenti tecnici pertinenti","Elenco dei quesiti"], instructions: "Preparare i documenti tecnici già disponibili e le domande da sottoporre al professionista." },
  "Verifica progetto": { items: ["Ultima versione degli elaborati","Osservazioni ricevute","Documentazione di progetto pertinente"], instructions: "Portare l'ultima versione degli elaborati e le eventuali osservazioni ricevute." }
 },
 "Commercialista": {
  "Consulenza": { items: ["Elenco sintetico dei quesiti","Documenti richiesti dallo studio"], instructions: "Preparare un elenco sintetico dei quesiti. Non inserire credenziali o documenti fiscali riservati in questa pagina dimostrativa." },
  "Appuntamento dichiarativo": { items: ["Documenti richiesti dallo studio","Eventuali comunicazioni pertinenti"], instructions: "Lo studio comunicherà tramite un canale protetto i documenti strettamente necessari. Non inviare credenziali o dati fiscali riservati tramite questo QR demo." },
  "Richiesta preventivo": { items: ["Descrizione del servizio richiesto","Esigenze e tempistiche"], instructions: "Descrivere il servizio richiesto senza condividere dati fiscali riservati in questa pagina demo." }
 },
 "Officina / meccanico": {
  "Diagnosi in officina": { items: ["Marca e modello del veicolo","Descrizione del problema","Libretto del veicolo, se richiesto","Recapito del proprietario"], instructions: "Indicare marca e modello e descrivere il problema. Non utilizzare il veicolo se non è sicuro." },
  "Tagliando": { items: ["Veicolo da consegnare","Libretto manutenzione, se disponibile","Eventuali richieste aggiuntive"], instructions: "Portare il veicolo e, se disponibile, il libretto di manutenzione. Eventuali operazioni aggiuntive saranno concordate con l'officina." },
  "Cambio gomme": { items: ["Marca e modello del veicolo","Misura pneumatici, se conosciuta","Eventuali esigenze di deposito"], instructions: "Indicare la misura degli pneumatici se conosciuta e comunicare eventuali esigenze organizzative all'officina." }
 },
 "Altra attività professionale": {
  "Appuntamento": { items: ["Motivo dell'incontro","Documenti richiesti dal professionista","Domande da discutere"], instructions: "L'attività comunicherà eventuali istruzioni specifiche. Preparare soltanto le informazioni necessarie al servizio." },
  "Consulenza": { items: ["Obiettivo della consulenza","Domande da discutere","Materiale pertinente già disponibile"], instructions: "Preparare le domande da sottoporre al professionista. Non inviare documenti riservati tramite questa demo." },
  "Sopralluogo / intervento": { items: ["Indirizzo del luogo","Descrizione dell'intervento","Fotografie, se utili e sicure","Indicazioni per l'accesso"], instructions: "Condividere indirizzo e descrizione organizzativa della richiesta. L'attività confermerà eventuali istruzioni aggiuntive." },
  "Richiesta preventivo": { items: ["Descrizione del servizio","Luogo dell'intervento, se necessario","Esigenze e tempistiche"], instructions: "Descrivere il servizio richiesto. Il preventivo sarà valutato e confermato dal professionista." }
 }
};
const defaultPreparation: PreparationTemplate = { items: ["Descrizione del servizio richiesto","Informazioni organizzative pertinenti","Eventuali documenti richiesti dall'attività"], instructions: "L'attività comunicherà eventuali istruzioni specifiche. Non condividere dati riservati tramite questa pagina dimostrativa." };
const getPreparationTemplate = (vertical: string, service: string): PreparationTemplate => preparationTemplates[vertical]?.[service] ?? defaultPreparation;
const navItems=[["Panoramica","▦"],["Richieste","◷"],["Agenda","▦"],["QR Pre-Visita","▣"],["Comunicazioni","✉"],["Risultati","↗"],["Impostazioni","⚙"]];
const today="2026-12-14";
const money=(n:number)=>new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR",maximumFractionDigits:0}).format(n);
export default function PlatformDashboard(){
 const [section,setSection]=useState("Panoramica");
 const [vertical,setVertical]=useState("Studio dentistico");
 const services=serviceCatalog[vertical]??serviceCatalog["Studio dentistico"];
 const [leads,setLeads]=useState(initialLeads);
 const [appointments,setAppointments]=useState(initialAppointments);
 const [filter,setFilter]=useState("Tutte");
 const [search,setSearch]=useState("");
 const [service,setService]=useState(services[0].name);
 const [patient,setPatient]=useState("Cliente demo");
 const [phone,setPhone]=useState("");
 const [qr,setQr]=useState("");
 const [qrLoading,setQrLoading]=useState(false);
 const [notice,setNotice]=useState("");
 const initialPrep = getPreparationTemplate("Studio dentistico", "Prima visita");
 const [checklist,setChecklist]=useState<string[]>(initialPrep.items);
 const [customChecklistItems,setCustomChecklistItems]=useState<string[]>([]);
 const [preparation,setPreparation]=useState(initialPrep.instructions);
 const [newChecklistItem,setNewChecklistItem]=useState("");
 const [showNew,setShowNew]=useState(false);
 const [newLead,setNewLead]=useState({name:"",phone:"",service:"Prima visita",note:""});
 const [showAppointment,setShowAppointment]=useState(false);
 const [newAppointment,setNewAppointment]=useState({name:"",service:"Prima visita",date:today,time:"12:00"});
 const [settings,setSettings]=useState({business:"Attività Demo",phone:"+39 011 000 0000",email:"segreteria@example.it",hours:"Lun–Ven, 09:00–18:00"});
 const selectedService=services.find(s=>s.name===service)??services[0];
 const filtered=useMemo(()=>leads.filter(l=>(filter==="Tutte"||l.status===filter)&&[l.name,l.service,l.phone,l.channel].join(" ").toLowerCase().includes(search.toLowerCase())),[leads,filter,search]);
 const flash=(s:string)=>{setNotice(s);window.setTimeout(()=>setNotice(""),3000)};
 useEffect(()=>{
   const template=getPreparationTemplate(vertical,service);
   setChecklist(template.items);
   setCustomChecklistItems([]);
   setPreparation(template.instructions);
   setNewChecklistItem("");
   setQr("");
 },[vertical,service]);
 const generateQr=async()=>{
   setQrLoading(true);
   try{
     const url=new URL("/prepara-demo",window.location.origin);
     url.searchParams.set("attivita",settings.business);
     url.searchParams.set("settore",vertical);
     url.searchParams.set("servizio",selectedService.name);
     url.searchParams.set("durata",String(selectedService.duration));
     url.searchParams.set("orari",settings.hours);
     url.searchParams.set("preparazione",preparation);
     url.searchParams.set("elementi",checklist.join("|"));
     const data=await QRCode.toDataURL(url.toString(),{width:420,margin:2,errorCorrectionLevel:"L",color:{dark:"#173b59",light:"#ffffff"}});
     setQr(data);
     flash("QR personalizzato generato: contiene il servizio e le informazioni configurate.");
   }catch{flash("Non è stato possibile generare il QR.");}
   finally{setQrLoading(false);}
 };
 const addLead=()=>{
   if(!newLead.name.trim()){flash("Inserisci il nome del contatto.");return;}
   setLeads(v=>[{id:Math.max(0,...v.map(x=>x.id))+1,name:newLead.name,phone:newLead.phone||"Non indicato",service:newLead.service,channel:"Inserimento manuale",status:"Nuova",priority:"Normale",time:"Adesso",note:newLead.note||"Richiesta inserita manualmente."},...v]);
   setNewLead({name:"",phone:"",service:"Prima visita",note:""});setShowNew(false);flash("Richiesta aggiunta.");
 };
 const addAppointment=()=>{
   if(!newAppointment.name.trim()){flash("Inserisci il nome del cliente.");return;}
   const duration=services.find(s=>s.name===newAppointment.service)?.duration??30;
   const start=(value:string)=>{const [h,m]=value.split(":").map(Number);return h*60+m;};
   const candidateStart=start(newAppointment.time),candidateEnd=candidateStart+duration;
   if(candidateEnd>24*60){flash("L'appuntamento supera la fine della giornata.");return;}
   const overlap=appointments.some(a=>{if(a.date!==newAppointment.date)return false;const existingStart=start(a.time);const existingEnd=existingStart+a.duration;return candidateStart<existingEnd&&existingStart<candidateEnd;});
   if(overlap){flash("Questo orario si sovrappone a un appuntamento già presente.");return;}
   setAppointments(v=>[...v,{id:Math.max(0,...v.map(x=>x.id))+1,name:newAppointment.name,service:newAppointment.service,date:newAppointment.date,time:newAppointment.time,duration}]);
   setShowAppointment(false);setNewAppointment({name:"",service:"Prima visita",date:today,time:"12:00"});flash("Appuntamento aggiunto all'agenda demo.");
 };
 const updateLead=(id:number,status:Lead["status"])=>{setLeads(v=>v.map(l=>l.id===id?{...l,status}:l));flash("Stato della richiesta aggiornato.");};
 const fmtDate=(d:string)=>new Date(d+"T12:00:00").toLocaleDateString("it-IT",{weekday:"short",day:"2-digit",month:"short"});
 return <main className="app">
 <style jsx global>{`
 @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap');
 *{box-sizing:border-box}body{margin:0;background:#f4f7fa;color:#183247;font-family:'DM Sans',sans-serif}.app{min-height:100vh;background:#f4f7fa;color:#183247}.shell{min-height:100vh;display:grid;grid-template-columns:248px minmax(0,1fr)}.sidebar{background:#fff;border-right:1px solid #e6edf2;padding:25px 16px;display:flex;flex-direction:column}.brand{display:flex;align-items:center;gap:11px;padding:0 10px 30px;font:800 20px Manrope;letter-spacing:-.7px;color:#15324c}.brandmark{width:37px;height:37px;border-radius:12px;background:linear-gradient(145deg,#2186c3,#125b91);display:grid;place-items:center;color:#fff;font-size:21px}.side-label{margin:0 11px 9px;color:#9aa9b5;font-size:9px;letter-spacing:1.3px;font-weight:800}.nav{width:100%;border:0;background:transparent;color:#738596;text-align:left;padding:12px 12px;border-radius:10px;font-size:12px;font-weight:700;display:flex;align-items:center;gap:12px;margin:2px 0}.nav span{width:19px;text-align:center;font-size:16px}.nav:hover{background:#f5f8fa}.nav.active{background:#e8f3fa;color:#176ca7}.side-bottom{margin-top:auto;border:1px solid #e8eef2;background:#fafcfd;border-radius:13px;padding:14px}.side-bottom small{display:inline-block;color:#2778a9;background:#e8f4fb;padding:5px 7px;border-radius:5px;font-weight:800;font-size:8px;letter-spacing:.5px}.side-bottom b{display:block;font-size:11px;margin-top:10px}.side-bottom p{font-size:9px;line-height:1.6;color:#8998a5;margin:6px 0 0}.main{min-width:0}.topbar{height:68px;background:#fff;border-bottom:1px solid #e8edf1;display:flex;align-items:center;justify-content:space-between;padding:0 34px}.crumb{font-size:11px;color:#91a0ad}.crumb b{color:#405a70}.topright{display:flex;align-items:center;gap:13px}.demo{border:1px solid #f0dfc2;background:#fff9ed;color:#9c742f;padding:7px 10px;border-radius:18px;font-size:9px;font-weight:800}.avatar{width:31px;height:31px;border-radius:50%;background:#e6f1f8;color:#236e9e;display:grid;place-items:center;font-size:10px;font-weight:800}.workspace{max-width:1480px;margin:auto;padding:32px 36px 60px}.heading{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:24px}.eyebrow{font-size:9px;font-weight:800;letter-spacing:1.3px;color:#8296a7}.heading h1{font:800 29px Manrope;letter-spacing:-1px;color:#18344e;margin:8px 0 6px}.heading p{font-size:11px;color:#8192a1;margin:0;line-height:1.6}.actions{display:flex;gap:8px;flex-wrap:wrap}.btn{border:1px solid #dfe8ee;background:#fff;color:#486277;border-radius:9px;padding:10px 13px;font-size:10px;font-weight:800}.btn.primary{background:#176ba8;color:#fff;border-color:#176ba8;box-shadow:0 4px 10px #176ba822}.btn:hover{filter:brightness(.98)}.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px;margin-bottom:16px}.kpi,.card{background:#fff;border:1px solid #e7edf1;border-radius:13px}.kpi{padding:16px 17px}.kpi-label{display:flex;justify-content:space-between;color:#8092a1;font-size:10px;font-weight:700}.kpi-icon{width:29px;height:29px;border-radius:9px;background:#edf5fa;color:#277bad;display:grid;place-items:center;font-size:15px}.kpi strong{display:block;font:800 25px Manrope;color:#1c3b57;margin:9px 0 3px}.kpi small{font-size:9px;color:#92a0ab}.grid{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(270px,.8fr);gap:15px;align-items:start}.stack{display:grid;gap:15px}.card{padding:18px;min-width:0}.cardhead{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}.cardhead h2{font:800 14px Manrope;color:#23415b;margin:0}.cardhead p{font-size:9px;color:#91a0ac;margin:4px 0 0}.link{border:0;background:transparent;color:#2778a9;font-size:10px;font-weight:800}.bars{height:150px;display:flex;align-items:end;gap:12px;padding:8px 6px 0;border-bottom:1px solid #edf1f4}.barcol{height:100%;flex:1;display:flex;flex-direction:column;justify-content:end;align-items:center;gap:7px}.bar{width:min(27px,70%);background:#dcebf5;border-radius:5px 5px 2px 2px;min-height:5px}.bar.strong{background:#2a83ba}.barcol small{font-size:8px;color:#8e9da9}.legend{font-size:9px;color:#8b9ba8;margin-top:12px}.legend i{display:inline-block;width:7px;height:7px;background:#2a83ba;border-radius:2px;margin-right:5px}.leadrow,.appointment{display:flex;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid #eff2f5}.leadrow:last-child,.appointment:last-child{border:0}.person{width:34px;height:34px;border-radius:10px;background:#edf4f8;color:#387ba3;display:grid;place-items:center;font-size:10px;font-weight:800;flex:none}.grow{flex:1;min-width:0}.grow b{display:block;font-size:10px;color:#38536a}.grow small{display:block;font-size:9px;color:#8c9ca8;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pill{border-radius:20px;padding:5px 8px;font-size:8px;font-weight:800;white-space:nowrap;background:#fff5e6;color:#a47734}.pill.green{background:#eaf6ef;color:#43835e}.pill.blue{background:#eaf3fa;color:#367da8}.datebox{width:40px;height:42px;border-radius:9px;background:#edf5fa;color:#2877a5;display:grid;place-content:center;text-align:center;flex:none}.datebox b{font:800 15px Manrope}.datebox small{font-size:8px;text-transform:uppercase}.filters{display:flex;gap:8px;align-items:center;margin-bottom:13px;flex-wrap:wrap}.search,.select,.field input,.field textarea,.field select{border:1px solid #e0e8ed;background:#fff;border-radius:8px;padding:10px 11px;font:10px 'DM Sans';color:#3f5b70;outline:none}.search{flex:1;min-width:150px}.tablewrap{overflow:auto}.table{width:100%;border-collapse:collapse;min-width:640px}.table th{text-align:left;padding:10px 9px;background:#fafcfd;color:#98a6b1;font-size:8px;letter-spacing:.7px}.table td{padding:12px 9px;border-bottom:1px solid #eff2f4;color:#607789;font-size:10px}.table td:first-child{color:#36516a;font-weight:800}.table button{border:0;background:transparent;color:#2678a9;font-size:9px;font-weight:800}.empty{text-align:center;color:#93a1ac;padding:25px;font-size:10px}.featuregrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}.feature{border:1px solid #e8eef2;border-radius:12px;padding:15px;background:#fff}.featureicon{width:34px;height:34px;border-radius:10px;background:#edf5fa;color:#277bad;display:grid;place-items:center;font-size:17px;margin-bottom:10px}.feature b{font-size:11px;color:#29475f}.feature p{font-size:9px;line-height:1.6;color:#8797a4;margin:6px 0 0}.qrgrid{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(260px,.8fr);gap:15px;align-items:start}.field{display:grid;gap:6px;margin:12px 0}.field label{font-size:9px;color:#6d8293;font-weight:800}.field input,.field select,.field textarea{width:100%}.checklist{display:grid;gap:10px;margin:15px 0}.checkline{display:flex;gap:9px;align-items:flex-start;font-size:10px;line-height:1.5;color:#516c80}.checkline input{accent-color:#1975b1;margin-top:1px}.qrpreview{display:grid;justify-items:center;gap:10px;padding:20px;background:#f8fbfd;border:1px solid #e8eef2;border-radius:12px}.qrpreview img{width:190px;height:190px;image-rendering:auto;background:#fff;padding:7px;border-radius:8px}.qrplaceholder{width:190px;height:190px;border:1px dashed #cbd9e2;border-radius:8px;display:grid;place-items:center;color:#8fa1af;font-size:11px;text-align:center;padding:20px}.qrpreview b{font-size:11px;color:#34546c}.qrpreview small{font-size:9px;color:#8999a6;text-align:center;line-height:1.5}.noticebox{background:#fff8eb;border:1px solid #f0e2c9;color:#806333;padding:12px;border-radius:9px;font-size:9px;line-height:1.6;margin-top:13px}.settingsgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.modalback{position:fixed;inset:0;background:#122b4066;z-index:20;display:grid;place-items:center;padding:18px}.modal{width:min(450px,100%);background:#fff;border-radius:15px;padding:22px;box-shadow:0 20px 70px #12283d30}.modal h2{font:800 17px Manrope;margin:0 0 16px;color:#1e3c56}.modalfoot{display:flex;justify-content:flex-end;gap:8px;margin-top:18px}.toast{position:fixed;right:22px;bottom:22px;z-index:40;background:#183c59;color:#fff;padding:12px 16px;border-radius:9px;font-size:10px;box-shadow:0 8px 25px #142b4030}.tagline{font-size:9px;color:#8b9ba7;line-height:1.6;margin-top:14px}.vertical{border:1px solid #e2eaf0;border-radius:8px;background:#fff;color:#496478;padding:8px;font:10px 'DM Sans';max-width:190px}
 @media(max-width:1100px){.shell{grid-template-columns:210px minmax(0,1fr)}.workspace{padding:25px 22px}.grid{grid-template-columns:1fr}.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
 @media(max-width:720px){.shell{grid-template-columns:1fr}.sidebar{padding:12px;border-right:0;border-bottom:1px solid #e6edf2}.brand{padding:0 8px 12px}.side-label,.side-bottom{display:none}.navlist{display:flex;overflow-x:auto;gap:4px}.nav{white-space:nowrap;width:auto;padding:9px 11px;font-size:10px}.nav span{width:auto}.topbar{height:54px;padding:0 15px}.workspace{padding:21px 14px 40px}.heading{align-items:flex-start;flex-direction:column}.heading h1{font-size:25px}.heading p{font-size:10px}.kpis{gap:8px}.kpi{padding:12px}.kpi strong{font-size:21px}.kpi-label{font-size:9px}.grid,.qrgrid{grid-template-columns:1fr}.featuregrid{grid-template-columns:1fr}.settingsgrid{grid-template-columns:1fr}.card{padding:14px}.actions{width:100%}.actions .btn{flex:1}.vertical{max-width:145px}.topright{gap:7px}.demo{font-size:8px}}
 `}</style>
 <div className="shell">
  <aside className="sidebar">
   <div className="brand"><span className="brandmark">↗</span> flusso<span style={{color:"#247bb2"}}>.</span></div>
   <div className="side-label">WORKSPACE</div>
   <div className="navlist">{navItems.map(([label,icon])=><button key={label} className={"nav "+(section===label?"active":"")} onClick={()=>setSection(label)}><span>{icon}</span>{label}</button>)}</div>
   <div className="side-bottom"><small>AMBIENTE DIMOSTRATIVO</small><b>Il tuo lavoro, sempre sotto controllo.</b><p>Le informazioni mostrate sono dati di esempio. Nessuna chiamata o prenotazione reale viene gestita da questa demo.</p></div>
  </aside>
  <section className="main">
   <header className="topbar"><div className="crumb">Workspace <b> / {section}</b></div><div className="topright"><select className="vertical" value={vertical} onChange={e=>{const v=e.target.value;setVertical(v);setService(serviceCatalog[v][0].name);}}><option>Studio dentistico</option><option>Termoidraulico</option><option>Elettricista</option><option>Centro estetico</option><option>Parrucchiere / barbiere</option><option>Studio legale</option><option>Commercialista</option><option>Studio tecnico</option><option>Officina / meccanico</option><option>Altra attività professionale</option></select><span className="demo">● DEMO</span><div className="avatar">SR</div></div></header>
   <div className="workspace">
    <div className="heading"><div><div className="eyebrow">IL TUO CENTRO OPERATIVO <span>•</span> {settings.business.toUpperCase()}</div><h1>{section==="Panoramica"?"Tutto il lavoro, in un unico posto.":section}</h1><p>{section==="Panoramica"?"Recupera richieste, organizza appuntamenti e prepara i clienti senza rincorrere telefonate e messaggi.":section==="QR Pre-Visita"?"Prepara una pagina personalizzata per ogni servizio e condividila con un QR code.": "Gestisci il flusso dei clienti con strumenti semplici, collegati tra loro."}</p></div><div className="actions">{section==="Agenda"?<button className="btn primary" onClick={()=>setShowAppointment(true)}>＋ Nuovo appuntamento</button>:section==="Richieste"?<button className="btn primary" onClick={()=>setShowNew(true)}>＋ Nuova richiesta</button>:null}</div></div>
    {section==="Panoramica"&&<>
     <div className="kpis"><div className="kpi"><div className="kpi-label">Richieste da gestire <span className="kpi-icon">◷</span></div><strong>{leads.filter(l=>l.status==="Nuova").length+7}</strong><small>Tra chiamate e messaggi</small></div><div className="kpi"><div className="kpi-label">Appuntamenti fissati <span className="kpi-icon">▦</span></div><strong>{appointments.length+18}</strong><small>Nel periodo dimostrativo</small></div><div className="kpi"><div className="kpi-label">Opportunità recuperate <span className="kpi-icon">↗</span></div><strong>12</strong><small>Dato simulato</small></div><div className="kpi"><div className="kpi-label">Valore potenziale <span className="kpi-icon">€</span></div><strong>{money(1840)}</strong><small>Stima dimostrativa, non ricavi</small></div></div>
     <div className="grid"><div className="stack"><div className="card"><div className="cardhead"><div><h2>Attività ricevute</h2><p>Andamento settimanale · dati dimostrativi</p></div><span className="pill blue">Ultimi 7 giorni</span></div><div className="bars">{[38,56,45,75,52,92,66].map((h,i)=><div className="barcol" key={i}><div className={"bar "+(i===5?"strong":"")} style={{height:h+"%"}}/><small>{["Lun","Mar","Mer","Gio","Ven","Sab","Dom"][i]}</small></div>)}</div><div className="legend"><i/> Richieste gestite · valori simulati</div></div><div className="card"><div className="cardhead"><div><h2>Ultime richieste</h2><p>Contatti che richiedono attenzione</p></div><button className="link" onClick={()=>setSection("Richieste")}>Vedi tutte →</button></div>{leads.slice(0,3).map(l=><div className="leadrow" key={l.id}><div className="person">{l.name.split(" ").map(x=>x[0]).join("")}</div><div className="grow"><b>{l.name}</b><small>{l.service} · {l.time}</small></div><span className={"pill "+(l.status==="Confermata"?"green":l.priority==="Alta"?"":"blue")}>{l.status}</span></div>)}</div></div>
     <div className="stack"><div className="card"><div className="cardhead"><div><h2>Prossimi appuntamenti</h2><p>Agenda condivisa · demo locale</p></div><button className="link" onClick={()=>setSection("Agenda")}>Apri agenda →</button></div>{appointments.slice(0,3).map(a=><div className="appointment" key={a.id}><div className="datebox"><b>{a.date.slice(-2)}</b><small>{new Date(a.date+"T12:00:00").toLocaleDateString("it-IT",{month:"short"})}</small></div><div className="grow"><b>{a.name}</b><small>{a.time} · {a.service}</small></div></div>)}</div><div className="card"><div className="cardhead"><div><h2>Flusso clienti</h2><p>Dal primo contatto all'appuntamento</p></div></div><div className="feature"><div className="featureicon">☎</div><b>Risposta anche quando sei occupato</b><p>L'assistente può raccogliere richieste, verificare gli orari e passare la chiamata secondo le regole impostate.</p></div><div className="feature" style={{marginTop:9}}><div className="featureicon">▣</div><b>Il cliente arriva preparato</b><p>Checklist e istruzioni personalizzate inviate prima dell'appuntamento.</p></div></div></div></div>
    </>}
    {section==="Richieste"&&<div className="card"><div className="cardhead"><div><h2>Richieste e contatti</h2><p>Un'unica coda per chiamate, messaggi e inserimenti manuali.</p></div><button className="btn primary" onClick={()=>setShowNew(true)}>＋ Aggiungi</button></div><div className="filters"><input className="search" placeholder="Cerca nome, servizio o numero..." value={search} onChange={e=>setSearch(e.target.value)}/><select className="select" value={filter} onChange={e=>setFilter(e.target.value)}><option>Tutte</option><option>Nuova</option><option>In gestione</option><option>Confermata</option></select></div><div className="tablewrap"><table className="table"><thead><tr><th>CONTATTO</th><th>RICHIESTA</th><th>CANALE</th><th>STATO</th><th>AZIONE</th></tr></thead><tbody>{filtered.map(l=><tr key={l.id}><td>{l.name}<br/><small>{l.phone}</small></td><td>{l.service}<br/><small>{l.time}</small></td><td>{l.channel}</td><td><span className={"pill "+(l.status==="Confermata"?"green":l.status==="In gestione"?"blue":"")}>{l.status}</span></td><td><button onClick={()=>updateLead(l.id,l.status==="Nuova"?"In gestione":l.status==="In gestione"?"Confermata":"Nuova")}>{l.status==="Nuova"?"Prendi in carico":l.status==="In gestione"?"Conferma":"Riapri"}</button></td></tr>)}</tbody></table>{filtered.length===0&&<div className="empty">Nessuna richiesta trovata.</div>}</div><p className="tagline">Dati di esempio: gli stati e gli inserimenti vengono conservati soltanto nella sessione dimostrativa.</p></div>}
    {section==="Agenda"&&<div className="card"><div className="cardhead"><div><h2>Agenda appuntamenti</h2><p>Controllo base dei conflitti per la demo. Non sincronizzata con telefonia o calendari esterni.</p></div><button className="btn primary" onClick={()=>setShowAppointment(true)}>＋ Nuovo appuntamento</button></div>{appointments.slice().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(a=><div className="appointment" key={a.id}><div className="datebox"><b>{a.date.slice(-2)}</b><small>{new Date(a.date+"T12:00:00").toLocaleDateString("it-IT",{month:"short"})}</small></div><div className="grow"><b>{a.time} · {a.name}</b><small>{a.service} · {a.duration} minuti</small></div><button className="link" onClick={()=>{setAppointments(v=>v.filter(x=>x.id!==a.id));flash("Appuntamento rimosso dalla demo.");}}>Rimuovi</button></div>)}<p className="tagline">La disponibilità reale condivisa richiede un database e un servizio di prenotazione transazionale, non ancora collegati.</p></div>}
    {section==="QR Pre-Visita"&&<div className="qrgrid"><div className="card"><div className="cardhead"><div><h2>Prepara il cliente prima del servizio</h2><p>Genera un QR con una checklist associata al servizio selezionato.</p></div><span className="pill blue">Modulo QR</span></div><div className="field"><label>{vertical==="Studio dentistico"?"Nome paziente (facoltativo)":"Nome cliente (facoltativo)"}</label><input value={patient} onChange={e=>setPatient(e.target.value)} placeholder="Nome e cognome"/></div><div className="field"><label>Servizio prenotato</label><select value={service} onChange={e=>setService(e.target.value)}>{services.map(s=><option key={s.name}>{s.name}</option>)}</select></div><div className="field"><label>Numero per invio futuro (facoltativo)</label><input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+39 ..."/><small style={{fontSize:9,color:"#8999a6"}}>Resta soltanto nella demo: non viene inserito nel QR e non viene inviato.</small></div><h3 style={{fontSize:11,color:"#36536a"}}>Checklist per {service}</h3><div className="checklist">{getPreparationTemplate(vertical,service).items.concat(customChecklistItems).map((x)=><label className="checkline" key={x}><input type="checkbox" checked={checklist.includes(x)} onChange={e=>setChecklist(v=>e.target.checked?[...v,x]:v.filter(item=>item!==x))}/>{x}</label>)}</div><div className="field"><label>Aggiungi una voce personalizzata</label><div style={{display:"flex",gap:8}}><input value={newChecklistItem} onChange={e=>setNewChecklistItem(e.target.value)} placeholder="Es. portare un documento specifico"/><button className="btn" type="button" onClick={()=>{const item=newChecklistItem.trim();if(item&&!getPreparationTemplate(vertical,service).items.concat(customChecklistItems).includes(item)){setCustomChecklistItems(v=>[...v,item]);setChecklist(v=>[...v,item]);setNewChecklistItem("");}}}>＋ Aggiungi</button></div></div><div className="field"><label>Indicazioni del professionista / dell'attività</label><textarea rows={4} value={preparation} onChange={e=>setPreparation(e.target.value)} placeholder="Scrivi le istruzioni approvate per questo servizio..."/></div><button className="btn primary" style={{width:"100%",marginTop:15}} onClick={generateQr} disabled={qrLoading}>{qrLoading?"Generazione...":"Genera QR code dimostrativo"}</button><p className="tagline">Il QR contiene settore, servizio, istruzioni e voci selezionate. Nome e numero del cliente restano fuori dal link. Questa demo genera la pagina QR localmente: SMS/WhatsApp e prenotazioni reali non sono collegati.</p></div><div className="card"><div className="cardhead"><div><h2>Anteprima QR</h2><p>Condividi la preparazione con il cliente.</p></div></div><div className="qrpreview">{qr?<img src={qr} alt="QR code dimostrativo"/>:<div className="qrplaceholder">Il QR apparirà qui dopo la generazione</div>}<b>{patient||"Cliente demo"}</b><small>{vertical} · {service} · {selectedService.duration} minuti</small>{qr&&<button className="btn" onClick={()=>{const a=document.createElement("a");a.href=qr;a.download="qr-preparazione-demo.png";a.click();}}>Scarica QR</button>}</div><div className="noticebox">Anteprima non collegata a un archivio pazienti. Non inserire dati sanitari reali in questa demo.</div></div></div>}
    {section==="Comunicazioni"&&<div className="featuregrid">{[["WhatsApp","Messaggi di conferma, raccolta informazioni e foto, con autorizzazioni e modelli approvati."],["SMS","Promemoria e link personali quando il cliente non utilizza WhatsApp."],["Email","Riepiloghi, documenti amministrativi e comunicazioni della segreteria."],["Unica cronologia","Telefonate, messaggi e appuntamenti associati alla stessa richiesta."]].map(([t,d])=><div className="feature" key={t}><div className="featureicon">✉</div><b>{t}</b><p>{d}</p><span className="pill" style={{display:"inline-block",marginTop:12}}>Integrazione da collegare</span></div>)}</div>}
    {section==="Risultati"&&<><div className="kpis"><div className="kpi"><div className="kpi-label">Chiamate gestite</div><strong>86</strong><small>Dato simulato</small></div><div className="kpi"><div className="kpi-label">Richieste recuperate</div><strong>24</strong><small>Dato simulato</small></div><div className="kpi"><div className="kpi-label">Appuntamenti acquisiti</div><strong>19</strong><small>Dato simulato</small></div><div className="kpi"><div className="kpi-label">Valore attribuito</div><strong>{money(2760)}</strong><small>Stima dimostrativa</small></div></div><div className="card"><h2 style={{font:"800 14px Manrope"}}>Misura ciò che il sistema recupera</h2><p className="tagline">Nel prodotto reale, le metriche saranno calcolate da chiamate e prenotazioni effettivamente registrate. In questa demo sono numeri illustrativi e non rappresentano risultati di clienti.</p></div></>}
    {section==="Impostazioni"&&<div className="card"><div className="cardhead"><div><h2>Configurazione attività</h2><p>Informazioni e preferenze del workspace dimostrativo.</p></div></div><div className="settingsgrid"><div className="field"><label>Nome attività</label><input value={settings.business} onChange={e=>setSettings(v=>({...v,business:e.target.value}))}/></div><div className="field"><label>Telefono</label><input value={settings.phone} onChange={e=>setSettings(v=>({...v,phone:e.target.value}))}/></div><div className="field"><label>Email</label><input value={settings.email} onChange={e=>setSettings(v=>({...v,email:e.target.value}))}/></div><div className="field"><label>Orari di attività</label><input value={settings.hours} onChange={e=>setSettings(v=>({...v,hours:e.target.value}))}/></div></div><button className="btn primary" onClick={()=>flash("Impostazioni aggiornate nella demo.")}>Salva impostazioni demo</button><div className="noticebox">Per l'attivazione reale serviranno autenticazione, salvataggio server-side, ruoli e permessi, configurazione telefonica e accordi privacy.</div></div>}
   </div>
  </section>
 </div>
 {showNew&&<div className="modalback" onClick={()=>setShowNew(false)}><div className="modal" onClick={e=>e.stopPropagation()}><h2>Nuova richiesta</h2><div className="field"><label>Nome contatto *</label><input value={newLead.name} onChange={e=>setNewLead(v=>({...v,name:e.target.value}))}/></div><div className="field"><label>Telefono</label><input value={newLead.phone} onChange={e=>setNewLead(v=>({...v,phone:e.target.value}))}/></div><div className="field"><label>Servizio</label><select value={newLead.service} onChange={e=>setNewLead(v=>({...v,service:e.target.value}))}>{services.map(s=><option key={s.name}>{s.name}</option>)}</select></div><div className="field"><label>Note</label><textarea rows={3} value={newLead.note} onChange={e=>setNewLead(v=>({...v,note:e.target.value}))}/></div><div className="modalfoot"><button className="btn" onClick={()=>setShowNew(false)}>Annulla</button><button className="btn primary" onClick={addLead}>Aggiungi richiesta</button></div></div></div>}
 {showAppointment&&<div className="modalback" onClick={()=>setShowAppointment(false)}><div className="modal" onClick={e=>e.stopPropagation()}><h2>Nuovo appuntamento</h2><div className="field"><label>Nome cliente *</label><input value={newAppointment.name} onChange={e=>setNewAppointment(v=>({...v,name:e.target.value}))}/></div><div className="field"><label>Servizio</label><select value={newAppointment.service} onChange={e=>setNewAppointment(v=>({...v,service:e.target.value}))}>{services.map(s=><option key={s.name}>{s.name}</option>)}</select></div><div className="field"><label>Data</label><input type="date" value={newAppointment.date} onChange={e=>setNewAppointment(v=>({...v,date:e.target.value}))}/></div><div className="field"><label>Ora</label><input type="time" value={newAppointment.time} onChange={e=>setNewAppointment(v=>({...v,time:e.target.value}))}/></div><div className="modalfoot"><button className="btn" onClick={()=>setShowAppointment(false)}>Annulla</button><button className="btn primary" onClick={addAppointment}>Salva appuntamento</button></div></div></div>}
 {notice&&<div className="toast">{notice}</div>}
 </main>;
}
