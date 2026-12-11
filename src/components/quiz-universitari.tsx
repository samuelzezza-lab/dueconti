"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./quiz-universitari.module.css";
import { readSamuelSession, refreshSamuelSession } from "@/lib/samuel-auth";

const SUPABASE_URL = "https://eivmktaoxyynjhhwmeri.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVpdm1rdGFveHl5bmpoaHdtZXJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg4NTY5MzAsImV4cCI6MjA5NDQzMjkzMH0.XHBMsPMBJgtKU14kbS0tYqWUCTULZrVy69NG0T_MWMw";

type Faculty = { id: string; nome: string };
type Subject = {
  id: string;
  nome: string;
  facolta_id: string;
  anno_corso: number | null;
  corso_di_laurea: string | null;
};
type Question = {
  id: string;
  testo_domanda: string;
  opzioni: unknown;
  risposta_corretta?: string;
  spiegazione?: string | null;
  risposta_utente?: string | null;
};

async function readRows<T,>(table: string, query: Record<string, string>): Promise<T[]> {
  const url = new URL(`${SUPABASE_URL}/rest/v1/${encodeURIComponent(table)}`);
  url.search = new URLSearchParams(query).toString();
  const response = await fetch(url.toString(), {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Non riesco a leggere il catalogo.");
  }
  return response.json() as Promise<T[]>;
}

function shuffle<T,>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function getOptions(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item));
  if (value && typeof value === "object") return Object.values(value as Record<string, unknown>).map(String);
  return [];
}

export default function QuizUniversitari({ examMode = false, reviewMode = false }: { examMode?: boolean; reviewMode?: boolean }) {
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [query, setQuery] = useState("");
  const [facultyFilter, setFacultyFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [score, setScore] = useState(0);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState("");
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(7 * 60);
  const [pendingAutoStart, setPendingAutoStart] = useState(false);
  const [attemptId, setAttemptId] = useState("");
  const [limitResetAt, setLimitResetAt] = useState<string | null>(null);
  const [showLimitBanner, setShowLimitBanner] = useState(false);

  useEffect(() => {
    if (!examMode && !reviewMode) return;
    let active = true;
    async function restoreAttempt() {
      try {
        const saved = sessionStorage.getItem("samuel-university-exam-v1");
        if (!saved) { window.location.replace("/app?section=Quiz%20universitari"); return; }
        const exam = JSON.parse(saved) as { subject: Subject; questions: Question[]; answers?: Record<string, string>; secondsLeft?: number; attemptId?: string };
        if (!active) return;
        setSelectedSubject(exam.subject);
        setAttemptId(exam.attemptId || "");
        setAnswers(exam.answers || {});
        setQuestionIndex(0);
        setSelectedAnswer(exam.answers?.[exam.questions[0]?.id] || "");
        setSecondsLeft(typeof exam.secondsLeft === "number" ? exam.secondsLeft : 420);

        if (reviewMode) {
          const current = readSamuelSession();
          const session = current ? await refreshSamuelSession(current) : null;
          if (!session?.access_token || !exam.attemptId) throw new Error("Accedi di nuovo per visualizzare la correzione.");
          const response = await fetch(`${SUPABASE_URL}/functions/v1/university-quiz`, {
            method: "POST",
            headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
            body: JSON.stringify({ action: "review", attempt_id: exam.attemptId }),
            cache: "no-store",
            signal: AbortSignal.timeout(12000),
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok || !result?.completed || !Array.isArray(result.questions)) {
            throw new Error(typeof result?.error === "string" ? result.error : "La correzione non è ancora disponibile. Riprova.");
          }
          if (!active) return;
          const reviewed = result.questions as Question[];
          const reviewedAnswers = Object.fromEntries(reviewed.map(question => [question.id, question.risposta_utente || ""]));
          setQuestions(reviewed);
          setAnswers(reviewedAnswers);
          setScore(Number(result.score || 0));
          setFinished(true);
          sessionStorage.setItem("samuel-university-exam-v1", JSON.stringify({
            subject: exam.subject, questions: reviewed, answers: reviewedAnswers, secondsLeft: 0,
            attemptId: exam.attemptId, score: Number(result.score || 0), completed: true,
          }));
        } else {
          setQuestions(exam.questions);
          setFinished(false);
          if (typeof exam.secondsLeft === "number" && exam.secondsLeft <= 0) {
            void markAttemptComplete(exam.answers || {}).catch(error => {
              if (active) setQuizError(error instanceof Error ? error.message : "Non riesco a completare la prova.");
            });
          }
        }
      } catch (error) {
        if (active) setQuizError(error instanceof Error ? error.message : "Non riesco a recuperare la prova. Torna al catalogo e riprova.");
      }
    }
    void restoreAttempt();
    return () => { active = false; };
  }, [examMode, reviewMode]);

  useEffect(() => {
    if (!examMode || !questions.length || finished || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((remaining) => {
        if (remaining <= 1) {
          window.clearInterval(timer);
          void markAttemptComplete(answers).catch(error => {
            setQuizError(error instanceof Error ? error.message : "Non riesco a completare la prova. Riprova.");
          });
          return 0;
        }
        const next = remaining - 1;
        try { sessionStorage.setItem("samuel-university-exam-v1", JSON.stringify({ subject: selectedSubject, questions, answers, secondsLeft: next, attemptId })); } catch {}
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [examMode, questions, finished, answers, selectedSubject, attemptId, secondsLeft]);

  useEffect(() => {
    if (examMode && finished) window.location.replace("/quiz-universitari/correzioni");
  }, [examMode, finished]);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      try {
        const [facultyRows, subjectRows] = await Promise.all([
          readRows<Faculty>("facoltà", { select: "id,nome", order: "nome.asc" }),
          readRows<Subject>("materie", {
            select: "id,nome,facolta_id,anno_corso,corso_di_laurea",
            order: "nome.asc",
            limit: "1000",
          }),
        ]);
        if (!active) return;
        setFaculties(facultyRows);
        setSubjects(subjectRows);
        if (!examMode && !reviewMode) {
          try {
            const pendingId = sessionStorage.getItem("samuel-next-quiz-subject");
            const savedId = localStorage.getItem("samuel-active-subject-v1");
            let remoteId = "";
            try {
              const currentSession = readSamuelSession();
              const session = currentSession ? await refreshSamuelSession(currentSession) : null;
              if (session?.access_token) {
                const activeResponse = await fetch(`${SUPABASE_URL}/functions/v1/university-quiz`, {
                  method: "POST",
                  headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "get_active_subject" }), cache: "no-store",
            signal: AbortSignal.timeout(12000),
                });
                const activeResult = await activeResponse.json().catch(() => ({}));
                if (activeResponse.ok && typeof activeResult.subject_id === "string") remoteId = activeResult.subject_id;
              }
            } catch {}
            const preferredId = pendingId || remoteId || savedId;
            if (preferredId) {
              const preferred = subjectRows.find(subject => subject.id === preferredId);
              if (preferred) {
                setSelectedSubject(preferred);
                setQuery(preferred.nome);
                setSearchOpen(false);
                if (pendingId) setPendingAutoStart(true);
                localStorage.setItem("samuel-active-subject-v1", preferred.id);
              }
              if (pendingId) sessionStorage.removeItem("samuel-next-quiz-subject");
            }
          } catch {}
        }
      } catch {
        if (active) setCatalogError("Non riesco a caricare il catalogo. Riprova tra poco.");
      } finally {
        if (active) setCatalogLoading(false);
      }
    }
    loadCatalog();
    return () => { active = false; };
  }, []);

  const facultyNames = useMemo(
    () => new Map(faculties.map((faculty) => [faculty.id, faculty.nome])),
    [faculties],
  );

  const suggestions = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("it");
    if (term.length < 2 && !facultyFilter && !yearFilter) return [];
    return subjects.filter((subject) => {
      const matchesText = !term ||
        subject.nome.toLocaleLowerCase("it").includes(term) ||
        (subject.corso_di_laurea || "").toLocaleLowerCase("it").includes(term) ||
        (facultyNames.get(subject.facolta_id) || "").toLocaleLowerCase("it").includes(term);
      const matchesFaculty = !facultyFilter || subject.facolta_id === facultyFilter;
      const matchesYear = !yearFilter || String(subject.anno_corso || "") === yearFilter;
      return matchesText && matchesFaculty && matchesYear;
    }).slice(0, 12);
  }, [subjects, query, facultyFilter, yearFilter, facultyNames]);

  useEffect(() => {
    if (!pendingAutoStart || !selectedSubject || quizLoading) return;
    setPendingAutoStart(false);
    void startQuiz();
  }, [pendingAutoStart, selectedSubject, quizLoading]);

  const currentQuestion = questions[questionIndex];
  const currentOptions = currentQuestion ? getOptions(currentQuestion.opzioni) : [];

  function updateFilters(nextFaculty: string, nextYear: string) {
    setFacultyFilter(nextFaculty);
    setYearFilter(nextYear);
    setSelectedSubject(null);
    setSearchOpen(true);
    setQuizError("");
  }

  async function chooseSubject(subject: Subject) {
    setSelectedSubject(subject);
    try { localStorage.setItem("samuel-active-subject-v1", subject.id); } catch {}
    setShowLimitBanner(false);
    setLimitResetAt(null);
    setQuery(subject.nome);
    setSearchOpen(false);
    setQuestions([]);
    setFinished(false);
    setQuizError("");
    try {
      const currentSession = readSamuelSession();
      const session = currentSession ? await refreshSamuelSession(currentSession) : null;
      if (session?.access_token) {
        await fetch(`${SUPABASE_URL}/functions/v1/university-quiz`, {
          method: "POST",
          headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ action: "set_active_subject", subject_id: subject.id }),
          cache: "no-store",
            signal: AbortSignal.timeout(12000),
        });
      }
    } catch {}
  }

  async function startQuiz() {
    if (!selectedSubject) return;
    setQuizLoading(true);
    setQuizError("");
    try {
      const currentSession = readSamuelSession();
      let session: ReturnType<typeof readSamuelSession> = null;
      try { session = currentSession ? await refreshSamuelSession(currentSession) : null; }
      catch { throw new Error("Sessione scaduta. Accedi di nuovo al tuo account."); }
      if (!session?.access_token) {
        throw new Error("Il catalogo è gratuito, ma per avviare un quiz e salvare i risultati serve un account. Accedi con Google oppure con email e password.");
      }

      const activeResponse = await fetch(`${SUPABASE_URL}/functions/v1/university-quiz`, {
        method: "POST",
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_active_subject", subject_id: selectedSubject.id }),
        cache: "no-store",
            signal: AbortSignal.timeout(12000),
      });
      if (!activeResponse.ok) throw new Error("Non riesco a salvare la materia attiva. Riprova.");
      const response = await fetch(`${SUPABASE_URL}/functions/v1/university-quiz`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "start", subject_id: selectedSubject.id, mode: "exam" }),
        cache: "no-store",
            signal: AbortSignal.timeout(12000),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (result?.reason === "daily_limit" && result?.reset_at) {
          setLimitResetAt(String(result.reset_at));
          setShowLimitBanner(true);
          return;
        }
        throw new Error(typeof result?.error === "string" ? result.error : "Non riesco ad avviare il quiz. Riprova.");
      }
      const usable = Array.isArray(result?.questions) ? result.questions as Question[] : [];
      if (usable.length !== 10 || typeof result?.attempt_id !== "string") {
        throw new Error("La prova ricevuta non è valida. Riprova.");
      }

      const id = result.attempt_id as string;
      setAttemptId(id);
      setQuestions(usable);
      setQuestionIndex(0);
      setSelectedAnswer("");
      setAnswers({});
      setScore(0);
      setFinished(false);

      const startedAt = result.resumed && result.started_at ? new Date(result.started_at).getTime() : Date.now();
      const elapsed = result.resumed && Number.isFinite(startedAt) ? Math.floor((Date.now() - startedAt) / 1000) : 0;
      const initialSeconds = Math.max(0, 420 - elapsed);
      setSecondsLeft(initialSeconds);
      try {
        sessionStorage.setItem("samuel-university-exam-v1", JSON.stringify({
          subject: selectedSubject, questions: usable, answers: {}, secondsLeft: initialSeconds, attemptId: id,
        }));
      } catch {}
      window.location.assign("/quiz-universitari/esame");
    } catch (error) {
      setQuizError(error instanceof Error ? error.message : "Impossibile avviare il quiz.");
    } finally {
      setQuizLoading(false);
    }
  }

  async function markAttemptComplete(finalAnswers: Record<string, string> = answers) {
    const savedExam = (() => {
      try {
        const saved = sessionStorage.getItem("samuel-university-exam-v1");
        return saved ? JSON.parse(saved) as { attemptId?: string; subject?: Subject } : null;
      } catch { return null; }
    })();
    const currentAttemptId = attemptId || String(savedExam?.attemptId || "");
    const subjectForSave = selectedSubject || savedExam?.subject || null;
    const current = readSamuelSession();
    const session = current ? await refreshSamuelSession(current) : null;
    if (!currentAttemptId || !session?.access_token) throw new Error("Sessione scaduta. Accedi di nuovo per consegnare la prova.");

    const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" };
    const completed = await fetch(`${SUPABASE_URL}/functions/v1/university-quiz`, {
      method: "POST", headers,
      body: JSON.stringify({ action: "complete", attempt_id: currentAttemptId, answers: finalAnswers }),
      cache: "no-store",
            signal: AbortSignal.timeout(12000),
    });
    const completion = await completed.json().catch(() => ({}));
    if (!completed.ok || !completion?.completed) throw new Error(completion?.error || "Non riesco a registrare la consegna. Riprova.");

    const reviewed = await fetch(`${SUPABASE_URL}/functions/v1/university-quiz`, {
      method: "POST", headers,
      body: JSON.stringify({ action: "review", attempt_id: currentAttemptId }),
      cache: "no-store",
            signal: AbortSignal.timeout(12000),
    });
    const result = await reviewed.json().catch(() => ({}));
    if (!reviewed.ok || !result?.completed || !Array.isArray(result.questions)) throw new Error(result?.error || "La correzione non è disponibile. Riprova.");

    const reviewedQuestions = result.questions as Question[];
    const reviewedAnswers = Object.fromEntries(reviewedQuestions.map(question => [question.id, question.risposta_utente || ""]));
    const finalScore = Number(result.score || 0);
    try {
      sessionStorage.setItem("samuel-university-exam-v1", JSON.stringify({
        subject: subjectForSave, questions: reviewedQuestions, answers: reviewedAnswers,
        secondsLeft: 0, attemptId: currentAttemptId, score: finalScore, completed: true,
      }));
    } catch {}
    setQuestions(reviewedQuestions);
    setAnswers(reviewedAnswers);
    setScore(finalScore);
    setFinished(true);
  }

  async function nextQuestion() {
    if (!currentQuestion || quizLoading) return;
    const finalAnswers = { ...answers, ...(selectedAnswer ? { [currentQuestion.id]: selectedAnswer } : {}) };
    setAnswers(finalAnswers);
    if (questionIndex + 1 >= questions.length) {
      setQuizLoading(true);
      try {
        await markAttemptComplete(finalAnswers);
      } catch (error) {
        setQuizError(error instanceof Error ? error.message : "Non riesco a consegnare la prova. Riprova.");
      } finally { setQuizLoading(false); }
      return;
    }
    setQuestionIndex((index) => index + 1);
    setSelectedAnswer(answers[questions[questionIndex + 1]?.id] || "");
    try { sessionStorage.setItem("samuel-university-exam-v1", JSON.stringify({ subject: selectedSubject, questions, answers: finalAnswers, secondsLeft, attemptId })); } catch {}
  }

  function previousQuestion() {
    if (questionIndex <= 0) return;
    setQuestionIndex((index) => index - 1);
    setSelectedAnswer(answers[questions[questionIndex - 1]?.id] || "");
  }

  function backToCatalog() {
    if (examMode || reviewMode) {
      try { sessionStorage.removeItem("samuel-university-exam-v1"); } catch {}
      window.location.assign("/app?section=Quiz%20universitari");
      return;
    }
    setQuestions([]);
    setFinished(false);
    setSelectedAnswer("");
    setQuizError("");
  }

  return (
    <main className={examMode || reviewMode ? styles.examPage : styles.page}>
      {!examMode && !reviewMode && <section className={styles.hero}>
        <span className={styles.eyebrow}>QUIZ UNIVERSITARI</span>
        <h1>Trova la materia.<br /><em>Inizia a esercitarti.</em></h1>
        <p>Scrivi il nome della materia oppure scegli facoltà e anno. Al resto pensiamo noi.</p>
      </section>}

      {!examMode && !reviewMode && !questions.length && !finished ? (
        <section className={styles.finder}>
          <div className={styles.finderTitle}>
            <span>1</span>
            <div><h2>Che materia devi preparare?</h2><p>Puoi cercarla direttamente o usare i filtri facoltativi.</p></div>
          </div>

          <label className={styles.searchLabel} htmlFor="subject-search">Cerca una materia</label>
          <div className={styles.searchBox}>
            <span aria-hidden="true">⌕</span>
            <input
              id="subject-search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSelectedSubject(null);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              placeholder="Es. Analisi, Diritto privato, Anatomia…"
              autoComplete="off"
            />
            {query && <button type="button" onClick={() => { setQuery(""); setSelectedSubject(null); setSearchOpen(true); }} aria-label="Cancella ricerca">×</button>}
          </div>

          <div className={styles.filters}>
            <label>Facoltà
              <select value={facultyFilter} onChange={(event) => updateFilters(event.target.value, yearFilter)}>
                <option value="">Tutte le facoltà</option>
                {faculties.map((faculty) => <option key={faculty.id} value={faculty.id}>{faculty.nome}</option>)}
              </select>
            </label>
            <label>Anno
              <select value={yearFilter} onChange={(event) => updateFilters(facultyFilter, event.target.value)}>
                <option value="">Tutti gli anni</option>
                {[1, 2, 3, 4, 5].map((year) => <option key={year} value={String(year)}>{year}° anno</option>)}
              </select>
            </label>
          </div>

          {catalogLoading && <p className={styles.helper}>Sto caricando le facoltà e le 551 materie…</p>}
          {catalogError && <p className={styles.error}>{catalogError}</p>}

          {searchOpen && !catalogLoading && (query.trim().length >= 2 || facultyFilter || yearFilter) && (
            <div className={styles.suggestions} role="listbox" aria-label="Materie trovate">
              {suggestions.map((subject) => (
                <button type="button" role="option" aria-selected={selectedSubject?.id === subject.id} key={subject.id} onClick={() => chooseSubject(subject)}>
                  <span className={styles.suggestionIcon}>↗</span>
                  <span className={styles.suggestionText}>
                    <b>{subject.nome}</b>
                    <small>{facultyNames.get(subject.facolta_id) || subject.corso_di_laurea || "Corso di laurea"}{subject.anno_corso ? ` · ${subject.anno_corso}° anno` : ""}</small>
                  </span>
                  <span className={styles.suggestionArrow}>→</span>
                </button>
              ))}
              {!suggestions.length && <p className={styles.noResults}>Nessuna materia trovata. Prova a cambiare ricerca o filtri.</p>}
              {suggestions.length === 12 && <p className={styles.moreResults}>Mostro i primi 12 risultati: aggiungi la facoltà o l’anno per restringere la ricerca.</p>}
            </div>
          )}

          {!searchOpen && selectedSubject && (
            <div className={styles.selectedSubject}>
              <span className={styles.selectedCheck}>✓</span>
              <div><small>MATERIA SELEZIONATA</small><b>{selectedSubject.nome}</b><span>{facultyNames.get(selectedSubject.facolta_id) || selectedSubject.corso_di_laurea}{selectedSubject.anno_corso ? ` · ${selectedSubject.anno_corso}° anno` : ""}</span></div>
              <button type="button" onClick={() => { setSelectedSubject(null); setSearchOpen(true); setShowLimitBanner(false); try { localStorage.removeItem("samuel-active-subject-v1"); } catch {} }} aria-label="Cambia materia">Cambia</button>
            </div>
          )}

          {selectedSubject && <p className={styles.helper}>Hai 5 quiz gratuiti ogni 24 ore per questa materia. La materia resta selezionata anche se torni più tardi.</p>}
          {selectedSubject && (
            <button type="button" className={styles.startButton} onClick={startQuiz} disabled={quizLoading}>
              {quizLoading ? "Preparo le domande…" : "Inizia il quiz · 10 domande"} <span>→</span>
            </button>
          )}
          {showLimitBanner && selectedSubject && (
            <div className={styles.limitBanner} role="alert" aria-labelledby="quiz-limit-title">
              <div className={styles.limitIcon}>⏱</div>
              <p className={styles.limitEyebrow}>LIMITE GRATUITO RAGGIUNTO</p>
              <h2 id="quiz-limit-title">Hai completato i 5 quiz gratuiti di {selectedSubject.nome}.</h2>
              <p>Ogni materia include 5 quiz gratuiti ogni 24 ore. I prossimi si sbloccano automaticamente il <strong>{limitResetAt ? new Date(limitResetAt).toLocaleString("it-IT", { dateStyle: "medium", timeStyle: "short" }) : "termine delle 24 ore"}</strong>.</p>
              <div className={styles.limitOffer}><strong>Vuoi continuare subito?</strong><span>Sblocca subito tutti i quiz disponibili di questa materia, senza il limite giornaliero: <b>0,99 € una tantum</b>.</span><button type="button" className={styles.unlockButton} disabled>Sblocca a 0,99 € · pagamenti in manutenzione</button><small>Stripe è temporaneamente non disponibile. Non verrà effettuato alcun addebito e nessun quiz sarà sbloccato finché il pagamento non sarà verificato.</small></div>
              <button type="button" className={styles.startButton} onClick={() => setShowLimitBanner(false)}>Va bene, torno più tardi</button>
              <button type="button" className={styles.retryButton} onClick={() => { setShowLimitBanner(false); setSelectedSubject(null); setQuery(""); setSearchOpen(true); try { localStorage.removeItem("samuel-active-subject-v1"); } catch {} }}>Scegli un'altra materia</button>
            </div>
          )}
          {quizError && <p className={styles.error}>{quizError}{/(account|sessione|conferma)/i.test(quizError) && <> <a href="/area-utente">Apri il tuo account ↗</a></>}</p>}
          {!catalogLoading && !catalogError && !query && !facultyFilter && !yearFilter && !selectedSubject && (
            <p className={styles.helper}>Suggerimento: scrivi anche solo “an” per vedere tutte le materie che iniziano o contengono quelle lettere.</p>
          )}
        </section>
      ) : null}

      {reviewMode && !finished && (
        <div className={styles.fullscreen}>
          <section className={styles.examShell}>
            <p className={styles.helper}>{quizError || "Recupero la correzione dal server…"}</p>
            {quizError && <button type="button" className={styles.startButton} onClick={backToCatalog}>Torna alle materie <span>→</span></button>}
          </section>
        </div>
      )}
      {examMode && !questions.length && !finished && <div className={styles.fullscreen}><section className={styles.examShell}><p className={styles.helper}>Sto preparando la prova…</p></section></div>}
      {examMode && currentQuestion && !finished && (
        <div className={styles.fullscreen}>
          <section className={styles.examShell}>
            <div className={styles.examHeader}>
              <div><span className={styles.examBrand}>SAMUEL <i>·</i> ESAME</span><strong>{selectedSubject?.nome}</strong></div>
              <button type="button" onClick={backToCatalog}>Esci dal quiz ✕</button>
            </div>
            {quizError && <div className={styles.error} role="alert"><p>{quizError}</p><button type="button" disabled={quizLoading} onClick={() => { if (quizLoading) return; setQuizLoading(true); setQuizError(""); void markAttemptComplete(answers).catch(error => setQuizError(error instanceof Error ? error.message : "Consegna non riuscita.")).finally(() => setQuizLoading(false)); }}>{quizLoading ? "Consegna…" : "Riprova consegna"}</button></div>}
            <div className={styles.examMeta}><span>DOMANDA {questionIndex + 1} <i>/</i> {questions.length}</span><span className={secondsLeft <= 60 ? styles.timerWarning : styles.timer}>TEMPO {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}</span></div>
            <div className={styles.progressTrack}><span style={{ width: `${((questionIndex + 1) / questions.length) * 100}%` }} /></div>
            <div className={styles.examQuestion}>
              <span className={styles.questionNumber}>QUESITO {String(questionIndex + 1).padStart(2, "0")}</span>
              <h2>{currentQuestion.testo_domanda}</h2>
              <p className={styles.examInstruction}>Seleziona una sola risposta. La correzione sarà mostrata soltanto al termine della prova.</p>
              <div className={styles.answers}>
                {currentOptions.map((option, index) => (
                  <button type="button" key={`${currentQuestion.id}-${index}`} className={selectedAnswer === option ? styles.chosen : ""} aria-pressed={selectedAnswer === option} disabled={quizLoading} onClick={() => { const updated = { ...answers, [currentQuestion.id]: option }; setSelectedAnswer(option); setAnswers(updated); try { sessionStorage.setItem("samuel-university-exam-v1", JSON.stringify({ subject: selectedSubject, questions, answers: updated, secondsLeft, attemptId })); } catch {} }}>
                    <span>{String.fromCharCode(65 + index)}</span>{option}{selectedAnswer === option ? <b>✓</b> : null}
                  </button>
                ))}
              </div>
            </div>
            <div className={styles.examFooter}><button type="button" className={styles.backQuestionButton} onClick={previousQuestion} disabled={questionIndex === 0 || quizLoading}>← Indietro</button><span>{selectedAnswer ? "Risposta selezionata" : "Puoi saltare e tornare dopo"}</span><button type="button" className={styles.startButton} onClick={nextQuestion} disabled={quizLoading}>{quizLoading ? "Consegna…" : questionIndex + 1 === questions.length ? "Consegna e correggi" : "Prossima"} <span>→</span></button></div>
          </section>
        </div>
      )}
      {reviewMode && finished && (
        <div className={styles.fullscreen}>
          <section className={styles.examShell}>
            <div className={styles.examHeader}><div><span className={styles.examBrand}>SAMUEL <i>·</i> RISULTATO</span><strong>{selectedSubject?.nome}</strong></div><button type="button" onClick={backToCatalog}>Esci ✕</button></div>
            <div className={styles.finalScore}><span className={styles.resultIcon}>{score >= Math.ceil(questions.length * 0.6) ? "✓" : "!"}</span><p>PROVA TERMINATA · CORREZIONE COMPLETA</p><h2>{score} <small>/ {questions.length}</small></h2><div className={styles.resultBar}><span style={{ width: `${(score / questions.length) * 100}%` }} /></div><strong>{Math.round((score / questions.length) * 100)}% di risposte corrette</strong></div>
            <div className={styles.reviewList}>
              {questions.map((question, index) => {
                const chosen = answers[question.id];
                const correct = chosen === question.risposta_corretta;
                return <article className={styles.reviewItem} key={question.id}>
                  <div className={styles.reviewHeading}><span>DOMANDA {index + 1}</span><b className={correct ? styles.reviewCorrect : styles.reviewWrong}>{correct ? "👍 Corretta" : "✕ Errata"}</b></div>
                  <h3>{question.testo_domanda}</h3>
                  <p className={styles.reviewYourAnswer}>La tua risposta: <strong>{chosen || "Nessuna risposta"}</strong></p>
                  {!correct && <p className={styles.reviewRightAnswer}>Risposta esatta: <strong>{question.risposta_corretta}</strong></p>}
                  {question.spiegazione && <p className={styles.reviewExplanation}>{question.spiegazione}</p>}
                </article>;
              })}
            </div>
            <div className={styles.examFooter}><span>Correzione completata.</span><button type="button" className={styles.startButton} onClick={backToCatalog}>Torna alle materie <span>→</span></button></div>
            <button type="button" className={styles.retryButton} onClick={() => { try { sessionStorage.setItem("samuel-next-quiz-subject", selectedSubject?.id || ""); sessionStorage.removeItem("samuel-university-exam-v1"); } catch {} window.location.assign("/app?section=Quiz%20universitari"); }}>Esegui un altro quiz · domande nuove ↗</button>
          </section>
        </div>
      )}
    </main>
  );
}
