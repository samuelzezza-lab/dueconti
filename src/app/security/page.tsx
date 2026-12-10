import type { Metadata } from "next";
export const metadata: Metadata = { title: "Stato del progetto" };
export default function ProjectStatusPage() {
  return <main className="legal-page"><div><p>TRASPARENZA</p><h1>Stato del progetto</h1><p>La versione attuale di Fuorisede è una preview interattiva che mostra la direzione del prodotto e alcune interazioni dimostrative.</p><h2>Disponibile nella preview</h2><p>Dashboard dimostrativa, navigazione tra le aree, quiz di esempio, selezione di prodotti, budget alimentare e calcolo della divisione di una spesa.</p><h2>In sviluppo</h2><p>Account, salvataggio dei dati, collegamento al catalogo SMLQUIZ, integrazione delle funzioni PrezzoSpesa, dati verificati sulle offerte e gestione reale dei gruppi di coinquilini.</p><h2>Importante</h2><p>Prezzi, date d'esame, nomi, importi e disponibilità mostrati nella preview sono dati illustrativi: non sono offerte in tempo reale né dati di utenti reali.</p></div></main>;
}
