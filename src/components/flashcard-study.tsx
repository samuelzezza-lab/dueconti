"use client";

import { useCallback, useEffect, useState } from "react";
import { readSamuelSession, refreshSamuelSession } from "@/lib/samuel-auth";
import styles from "./flashcard-study.module.css";

const DATA_URL = "https://eivmktaoxyynjhhwmeri.supabase.co";
const DATA_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVpdm1rdGFveHl5bmpoaHdtZXJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg4NTY5MzAsImV4cCI6MjA5NDQzMjkzMH0.XHBMsPMBJgtKU14kbS0tYqWUCTULZrVy69NG0T_MWMw";
type Card = { id:string; question:string; answer:string; type:string; difficulty:string; repetitions:number };
type StudySession = { subject_id:string; cards:Card[]; total:number; due:number; studied:number; available:boolean };

export default function FlashcardStudy({onChangeSubject}:{onChangeSubject?:()=>void}){
  const [session,setSession]=useState<StudySession|null>(null);
  const [subjectName,setSubjectName]=useState("");
  const [index,setIndex]=useState(0);
  const [revealed,setRevealed]=useState(false);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [known,setKnown]=useState(0);
  const [needsSubject,setNeedsSubject]=useState(false);
  const [unknown,setUnknown]=useState(0);
  const current=session?.cards[index];

  const request=useCallback(async(body:Record<string,string>)=>{
    const currentSession=readSamuelSession();
    const auth=currentSession?await refreshSamuelSession(currentSession):null;
    if(!auth?.access_token) throw new Error("Accedi con un account verificato per usare le flashcard.");
    const response=await fetch(`${DATA_URL}/functions/v1/university-flashcards`,{
      method:"POST",headers:{apikey:DATA_KEY,Authorization:`Bearer ${auth.access_token}`,"Content-Type":"application/json"},
      body:JSON.stringify(body),cache:"no-store",signal:AbortSignal.timeout(12000)
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(typeof data.error==="string"?data.error:"Operazione non disponibile.");
    return data;
  },[]);

  const load=useCallback(async()=>{
    setLoading(true);setError("");
    try{
      try {
        const data=await request({action:"session"});
        setSession(data as StudySession);
        setNeedsSubject(false);
      setIndex(0);setRevealed(false);
      if(data.subject_id){
        const url=new URL(`${DATA_URL}/rest/v1/materie`);
        url.search=new URLSearchParams({select:"nome",id:`eq.${data.subject_id}`,limit:"1"}).toString();
        const response=await fetch(url.toString(),{headers:{apikey:DATA_KEY,Authorization:`Bearer ${DATA_KEY}`},cache:"no-store",signal:AbortSignal.timeout(12000)});
        if(response.ok){const rows=await response.json();setSubjectName(rows?.[0]?.nome||"Materia attiva");}
      }
      } catch (e) {
        const message=e instanceof Error?e.message:"Non riesco a caricare le flashcard.";
        if(message.toLocaleLowerCase("it").includes("seleziona prima una materia")) setNeedsSubject(true);
        throw e;
      }
    }catch(e){setError(e instanceof Error?e.message:"Non riesco a caricare le flashcard.");}
    finally{setLoading(false);}
  },[request]);

  useEffect(()=>{void load();},[load]);

  async function rate(value:"known"|"unsure"|"unknown"){
    if(!current||saving)return;
    setSaving(true);setError("");
    try{
      await request({action:"review",flashcard_id:current.id,rating:value});
      if(value==="known")setKnown(n=>n+1);
      if(value==="unknown")setUnknown(n=>n+1);
      setSession(old=>old?{...old,cards:old.cards.filter(card=>card.id!==current.id),studied:old.studied+1,due:Math.max(0,old.due-1)}:old);
      setIndex(0);setRevealed(false);
    }catch(e){setError(e instanceof Error?e.message:"Non riesco a salvare il ripasso.");}
    finally{setSaving(false);}
  }

  if(loading)return <main className={styles.page}><div className={styles.loading}>Carico le flashcard della materia attiva…</div></main>;
  if(error&&!session&&needsSubject)return <main className={styles.page}><section className={styles.empty}><span className={styles.kicker}>FLASHCARD UNIVERSITARIE</span><h1>Prima scegli una materia</h1><p>Apri Quiz universitari, seleziona la materia che vuoi studiare e poi torna qui. Le flashcard useranno la stessa materia attiva.</p>{onChangeSubject?<button type="button" onClick={onChangeSubject}>Scegli materia ↗</button>:<a href="/?section=Quiz%20universitari">Scegli materia ↗</a>}</section></main>;
  if(error&&!session)return <main className={styles.page}><section className={styles.empty}><span className={styles.kicker}>FLASHCARD UNIVERSITARIE</span><h1>Il tuo spazio di ripasso</h1><p>{error}</p><a href="/area-utente">Apri l’area utente ↗</a></section></main>;
  if(!session)return <main className={styles.page}><section className={styles.empty}><h1>Seleziona prima una materia</h1><p>Apri Quiz universitari, scegli una materia e poi torna qui: le flashcard seguiranno la stessa materia attiva.</p><a href="/?section=Quiz%20universitari">Scegli materia ↗</a></section></main>;

  return <main className={styles.page}>
    <header className={styles.header}><div><span className={styles.kicker}>SAMUEL · STUDIO</span><h1>Flashcard</h1><p>{subjectName||"Materia attiva"} · schede verificate per il tuo percorso</p></div>{onChangeSubject?<button type="button" onClick={onChangeSubject}>Cambia materia nei Quiz ↗</button>:<a href="/?section=Quiz%20universitari">Cambia materia nei Quiz ↗</a>}</header>
    <div className={styles.stats}><div><b>{session.total}</b><span>Schede disponibili</span></div><div><b>{session.studied}</b><span>Schede studiate</span></div><div><b>{known}</b><span>Conosciute oggi</span></div><div><b>{unknown}</b><span>Da ripassare</span></div></div>
    {session.cards.length>0&&current?<>
      <div className={styles.progress}><span>SESSIONE DI STUDIO</span><b>{index+1} / {session.cards.length}</b><div className={styles.progressTrack}><i style={{width:`${((index+1)/session.cards.length)*100}%`}}/></div></div>
      <button type="button" className={styles.card} onClick={()=>setRevealed(v=>!v)} aria-label={revealed?"Mostra la domanda":"Mostra la risposta"}>
        <span className={styles.cardLabel}>{revealed?"RISPOSTA":"DOMANDA"} · {current.type}</span>
        <strong>{revealed?current.answer:current.question}</strong>
        <small>{revealed?"Tocca per tornare alla domanda":"Tocca la scheda per rivelare la risposta"}</small>
      </button>
      {!revealed?<button type="button" className={styles.reveal} onClick={()=>setRevealed(true)}>Mostra la risposta</button>:
        <div className={styles.ratings}><p>Quanto conoscevi questa risposta?</p><div>
          <button type="button" onClick={()=>void rate("unknown")} disabled={saving}>Da ripassare</button>
          <button type="button" onClick={()=>void rate("unsure")} disabled={saving}>Incerta</button>
          <button type="button" onClick={()=>void rate("known")} disabled={saving}>La conoscevo</button>
        </div></div>}
    </>:<section className={styles.empty}>
      <span className={styles.emptyIcon}>✦</span><h2>{session.total===0?"Le flashcard di questa materia sono in preparazione":"Hai completato il ripasso previsto"}</h2>
      <p>{session.total===0?"Le schede vengono pubblicate soltanto dopo il controllo della correttezza e delle fonti. Non mostriamo domande generiche o contenuti inventati. La materia resta in coda di preparazione finché la copertura non è verificata.":"Per oggi hai terminato le schede in scadenza. Torna più tardi: il sistema programmerà i prossimi ripassi."}</p>
      <button type="button" onClick={()=>void load()}>Aggiorna schede</button>
    </section>}
    {error&&<p className={styles.error}>{error}</p>}
  </main>;
}
