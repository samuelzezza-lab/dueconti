import Link from "next/link";
import {EditorialHeader,EditorialFooter} from "@/components/editorial-navigation";
export const metadata={title:"Chi siamo",description:"Scopri Samuel, il progetto indipendente che riunisce strumenti pratici per organizzare la vita quotidiana."};
const pillars=[
 ["01","Spesa","Cerca offerte, confronta prodotti e organizza il carrello con informazioni più chiare."],
 ["02","Casa","Organizza attività, impegni e spese condivise in uno spazio semplice da usare."],
 ["03","Finanze","Tieni sotto controllo entrate, uscite, budget e obiettivi."],
 ["04","Università","Quiz e strumenti di ripasso per preparare gli esami con un percorso organizzato."],
 ["05","Flashcard","Schede specifiche per materia, con ripetizione intelligente e progressi personali."]
];
const values=[
 ["Semplicità","Ogni funzione deve essere comprensibile al primo utilizzo. Riduciamo passaggi e complessità inutili."],
 ["Utilità concreta","Costruiamo strumenti intorno a bisogni reali, non funzioni aggiunte solo per riempire una pagina."],
 ["Trasparenza","Distinguiamo dati, condizioni e stime. Quando una fonte non conferma un dettaglio, il limite va dichiarato."]
];
export default function ChiSiamo(){return <main className="samuel-info-page">
 <EditorialHeader/>
 <div className="samuel-info-container">
  <section className="samuel-info-hero"><div className="samuel-info-eyebrow"><i/> IL PROGETTO SAMUEL</div><h1>La quotidianità,<br/><em>più semplice da gestire.</em></h1><p>Un progetto indipendente che riunisce strumenti pratici e informazioni chiare per aiutarti a organizzare meglio le piccole decisioni di ogni giorno.</p><div className="samuel-info-meta"><span>UN UNICO SPAZIO</span><b>·</b><span>STRUMENTI CONCRETI</span><b>·</b><span>INFORMAZIONI CHIARE</span></div></section>
  <section className="samuel-info-split"><div className="samuel-info-label">01 / PERCHÉ ESISTIAMO</div><div><h2>Meno tempo a rincorrere le cose.<br/><em>Più controllo sul quotidiano.</em></h2><p>La spesa, la gestione della casa, le spese condivise e il budget richiedono attenzione. Spesso, però, strumenti e informazioni sono sparsi o più complicati del necessario.</p><p>Samuel nasce per ridurre questa frammentazione: un punto di accesso a strumenti quotidiani progettati per essere immediati, leggibili e utili nella pratica.</p></div></section>
  <section className="samuel-info-section"><div className="samuel-info-section-head"><div><div className="samuel-info-label">02 / COSA TROVI</div><h2>Un progetto. Più strumenti.</h2></div><p>Ogni area affronta un’esigenza precisa, mantenendo la stessa attenzione alla chiarezza.</p></div><div className="samuel-info-pillar-grid">{pillars.map(([n,t,d])=><article key={n}><small>{n}</small><h3>{t}</h3><p>{d}</p></article>)}</div></section>
  <section className="samuel-info-section"><div className="samuel-info-label">03 / COME LAVORIAMO</div><h2>Tre principi, una direzione.</h2><div className="samuel-info-value-grid">{values.map(([t,d],i)=><article key={t}><small>0{i+1}</small><h3>{t}</h3><p>{d}</p></article>)}</div></section>
  <section className="samuel-info-founder"><div className="samuel-info-founder-mark">S.</div><div><div className="samuel-info-label">04 / CHI C’È DIETRO</div><h2>Un progetto indipendente, costruito con un’idea precisa.</h2><p>Samuel è un progetto indipendente, costruito per trasformare esigenze quotidiane e di studio in strumenti digitali accessibili. Le informazioni vengono presentate distinguendo i dati verificati, le stime e i limiti delle fonti esterne.</p><Link href="/fonti">Scopri fonti e metodo <span>→</span></Link></div></section>
  <section className="samuel-info-cta"><div><small>IL PROSSIMO PASSO</small><h2>Conosci gli strumenti.<br/><em>Usa quello che ti serve.</em></h2></div><Link href="/">Entra in Samuel <b>↗</b></Link></section>
 </div><EditorialFooter/></main>}
