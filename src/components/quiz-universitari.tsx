"use client";

import { useMemo, useState } from "react";
import styles from "./quiz-universitari.module.css";

const faculties = [
  ["Medicina", "Clinica, biologia, anatomia", "✚"],
  ["Giurisprudenza", "Diritto, procedura, istituzioni", "⚖"],
  ["Ingegneria", "Matematica, fisica, tecnologia", "⌁"],
  ["Economia", "Economia, finanza, statistica", "↗"],
  ["Scienze", "Chimica, fisica, biologia", "⚛"],
  ["Farmacia", "Farmacologia, chimica, tossicologia", "⚕"],
  ["Lettere", "Lingue, storia, letteratura", "▤"],
  ["Psicologia", "Psicologia, neuroscienze, sviluppo", "◉"],
];

const modes = [
  ["libero", "▶", "Allenamento libero", "Esercitati con calma e impara una domanda alla volta.", "Inizia ad allenarti", "Per imparare"],
  ["esame", "◷", "Simulazione d’esame", "Mettiti alla prova con una simulazione a tempo.", "Avvia simulazione", "Come all’esame"],
  ["errori", "↻", "Ripasso degli errori", "Torna sulle domande che hai sbagliato e consolida ciò che sai.", "Ripassa gli errori", "Per migliorare"],
];

export default function QuizUniversitari() {
  const [query, setQuery] = useState("");
  const [selectedFaculty, setSelectedFaculty] = useState("");
  const [selectedMode, setSelectedMode] = useState("");
  const [notice, setNotice] = useState("");

  const visibleFaculties = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("it");
    return faculties.filter((faculty) => {
      const name = faculty[0] as string;
      const description = faculty[1] as string;
      return (!selectedFaculty || name === selectedFaculty) &&
        (!term || name.toLocaleLowerCase("it").includes(term) || description.toLocaleLowerCase("it").includes(term));
    });
  }, [query, selectedFaculty]);

  function chooseMode(id: string, title: string) {
    setSelectedMode(id);
    setNotice("Hai scelto: " + title + ". Il collegamento alle domande verrà attivato nel passaggio successivo.");
  }

  function updateSearch(value: string) {
    setQuery(value);
    setSelectedFaculty("");
  }

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <div className={styles.eyebrow}><span /> IL TUO SPAZIO PER L’UNIVERSITÀ</div>
          <h1>Preparati agli esami.<br /><em>Un passo alla volta.</em></h1>
          <p>Allenati con le domande delle tue materie, verifica quello che sai e arriva all’esame con più sicurezza.</p>
          <button className={styles.heroButton} onClick={() => chooseMode("libero", "Allenamento libero")}>Inizia subito <span>→</span></button>
          <div className={styles.heroFoot}><b>25</b> facoltà <i /> <b>551</b> materie disponibili nel catalogo</div>
        </div>
        <div className={styles.heroArt} aria-hidden="true">
          <div className={styles.artHalo} />
          <div className={styles.book + " " + styles.bookBack} />
          <div className={styles.book + " " + styles.bookFront}><span>STUDIA</span></div>
          <div className={styles.cap}><i /></div>
          <div className={styles.artSpark}>✦</div>
          <div className={styles.artBadge}><b>Il tuo prossimo</b><strong>esame,</strong><span>più vicino.</span></div>
        </div>
      </section>

      <section className={styles.catalog}>
        <div className={styles.sectionHeading}>
          <div><span className={styles.kicker}>PARTI DA QUI</span><h2>Trova la tua materia</h2><p>Scegli una facoltà oppure cerca direttamente la materia che ti interessa.</p></div>
          <div className={styles.catalogCount}><b>25</b><span>facoltà</span><i /> <b>551</b><span>materie</span></div>
        </div>
        <div className={styles.search}>
          <span aria-hidden="true">⌕</span>
          <input value={query} onChange={(event) => updateSearch(event.target.value)} placeholder="Cerca una facoltà o una materia…" aria-label="Cerca una facoltà o una materia" />
          {query ? <button type="button" onClick={() => updateSearch("")} aria-label="Cancella ricerca">×</button> : null}
        </div>
        <div className={styles.facultyGrid}>
          {visibleFaculties.map((faculty) => (
            <button type="button" key={faculty[0]} className={styles.facultyCard} onClick={() => { setSelectedFaculty(selectedFaculty === faculty[0] ? "" : faculty[0] as string); setNotice(""); }}>
              <span className={styles.facultyIcon}>{faculty[2]}</span>
              <span className={styles.facultyText}><b>{faculty[0]}</b><small>{faculty[1]}</small></span>
              <span className={styles.cardArrow}>↗</span>
            </button>
          ))}
          {visibleFaculties.length === 0 ? <div className={styles.noResults}>Nessun risultato. Prova con un’altra parola.</div> : null}
        </div>
        {selectedFaculty ? <div className={styles.selectionNote}>Hai selezionato <b>{selectedFaculty}</b>. Qui compariranno le materie disponibili.</div> : null}
        <button type="button" className={styles.allFaculties} onClick={() => { setSelectedFaculty(""); updateSearch(""); }}>Mostra tutte le facoltà <span>→</span></button>
      </section>

      <section className={styles.modes}>
        <div className={styles.sectionHeading}><div><span className={styles.kicker}>SCEGLI COME STUDIARE</span><h2>Il tuo metodo, il tuo ritmo.</h2><p>Tre modi diversi per prepararti, in base a quello che ti serve.</p></div></div>
        <div className={styles.modeGrid}>
          {modes.map((mode) => (
            <button type="button" key={mode[0]} className={styles.modeCard + (selectedMode === mode[0] ? " " + styles.modeSelected : "")} onClick={() => chooseMode(mode[0], mode[2])}>
              <div className={styles.modeTop}><span className={styles.modeIcon}>{mode[1]}</span><small>{mode[5]}</small></div>
              <h3>{mode[2]}</h3><p>{mode[3]}</p>
              <span className={styles.modeAction}>{mode[4]} <b>→</b></span>
            </button>
          ))}
        </div>
        {notice ? <div className={styles.notice} role="status"><span>i</span><p>{notice}</p><button onClick={() => setNotice("")} aria-label="Chiudi">×</button></div> : null}
      </section>

      <section className={styles.progress}>
        <div className={styles.progressIcon}>↗</div>
        <div className={styles.progressCopy}><span className={styles.kicker}>IL TUO PERCORSO</span><h2>I tuoi progressi, un esame alla volta.</h2><p>Qui troverai i quiz completati, i risultati e gli argomenti su cui concentrarti.</p></div>
        <div className={styles.progressEmpty}><span>✦</span><b>Il tuo percorso inizia qui</b><small>Svolgi il primo quiz per vedere i tuoi risultati.</small></div>
      </section>
      <p className={styles.disclaimer}>Le domande e i risultati saranno collegati al tuo profilo quando completerai il primo allenamento.</p>
    </div>
  );
}
