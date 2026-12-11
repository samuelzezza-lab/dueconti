"use client";

import { useMemo, useState } from "react";
import styles from "./quiz-universitari.module.css";

const faculties = [
  { name: "Medicina", icon: "✚", subjects: "Clinica, biologia, anatomia" },
  { name: "Giurisprudenza", icon: "⚖", subjects: "Diritto, procedura, istituzioni" },
  { name: "Ingegneria", icon: "⌁", subjects: "Matematica, fisica, tecnologia" },
  { name: "Economia", icon: "↗", subjects: "Economia, finanza, statistica" },
  { name: "Scienze", icon: "⚛", subjects: "Chimica, fisica, biologia" },
  { name: "Farmacia", icon: "⚕", subjects: "Farmacologia, chimica, tossicologia" },
  { name: "Lettere", icon: "▤", subjects: "Lingue, storia, letteratura" },
  { name: "Psicologia", icon: "◉", subjects: "Psicologia, neuroscienze, sviluppo" },
];

const modes = [
  { id: "libero", icon: "▶", title: "Allenamento libero", text: "Esercitati con calma e impara una domanda alla volta.", action: "Inizia ad allenarti", tag: "Per imparare" },
  { id: "esame", icon: "◷", title: "Simulazione d’esame", text: "Mettiti alla prova con una simulazione a tempo.", action: "Avvia simulazione", tag: "Come all’esame" },
  { id: "errori", icon: "↻", title: "Ripasso degli errori", text: "Torna sulle domande che hai sbagliato e consolida ciò che sai.", action: "Ripassa gli errori", tag: "Per migliorare" },
];

export default function QuizUniversitari() {
  const [query, setQuery] = useState("");
  const [selectedFaculty, setSelectedFaculty] = useState("");
  const [selectedMode, setSelectedMode] = useState("");
  const [notice, setNotice] = useState("");

  const visibleFaculties = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("it");
    return faculties.filter((faculty) =>
      (!selectedFaculty || faculty.name === selectedFaculty) &&
      (!term || faculty.name.toLocaleLowerCase("it").includes(term) || faculty.subjects.toLocaleLowerCase("it").includes(term))
    );
  }, [query, selectedFaculty]);

  const chooseMode = (id: string, title: string) => {
    setSelectedMode(id);
    setNotice(`Hai scelto: ${title}. La schermata del quiz verrà aperta quando sarà completato il collegamento al catalogo delle domande.`);
  };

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
          <div className={styles.book bookBack} />
          <div className={styles.book bookFront}><span>STUDIA</span></div>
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
        <label className={styles.search}>
          <span aria-hidden="true">⌕</span>
          <input value={query} onChange={(event) => { setQuery(event.target.value); setSelectedFaculty(""); }} placeholder="Cerca una facoltà o una materia…" aria-label="Cerca una facoltà o una materia" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Cancella ricerca">×</button>}
        </label>
        <div className={styles.facultyGrid}>
          {visibleFaculties.map((faculty) => (
            <button type="button" key={faculty.name} className={styles.facultyCard} onClick={() => { setSelectedFaculty(selectedFaculty === faculty.name ? "" : faculty.name); setNotice(""); }}>
              <span className={styles.facultyIcon}>{faculty.icon}</span>
              <span className={styles.facultyText}><b>{faculty.name}</b><small>{faculty.subjects}</small></span>
              <span className={styles.cardArrow}>↗</span>
            </button>
          ))}
          {visibleFaculties.length === 0 && <div className={styles.noResults}>Nessun risultato. Prova con un’altra parola.</div>}
        </div>
        {selectedFaculty && <div className={styles.selectionNote}>Hai selezionato <b>{selectedFaculty}</b>. Il catalogo mostrerà qui le materie disponibili.</div>}
        <button type="button" className={styles.allFaculties} onClick={() => { setSelectedFaculty(""); setQuery(""); }}>Mostra tutte le facoltà <span>→</span></button>
      </section>

      <section className={styles.modes}>
        <div className={styles.sectionHeading}><div><span className={styles.kicker}>SCEGLI COME STUDIARE</span><h2>Il tuo metodo, il tuo ritmo.</h2><p>Tre modi diversi per prepararti, in base a quello che ti serve.</p></div></div>
        <div className={styles.modeGrid}>
          {modes.map((mode) => (
            <button type="button" key={mode.id} className={`${styles.modeCard} ${selectedMode === mode.id ? styles.modeSelected : ""}`} onClick={() => chooseMode(mode.id, mode.title)}>
              <div className={styles.modeTop}><span className={styles.modeIcon}>{mode.icon}</span><small>{mode.tag}</small></div>
              <h3>{mode.title}</h3><p>{mode.text}</p>
              <span className={styles.modeAction}>{mode.action} <b>→</b></span>
            </button>
          ))}
        </div>
        {notice && <div className={styles.notice} role="status"><span>i</span><p>{notice}</p><button onClick={() => setNotice("")} aria-label="Chiudi">×</button></div>}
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
