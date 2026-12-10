"use client";

import { useMemo, useState } from "react";

type Post = {
  id: number; name: string; handle: string; initials: string; color: string;
  time: string; place: string; group: string; text: string; likes: number;
  comments: number; tag: string; liked?: boolean;
};

const initialPosts: Post[] = [
  { id: 1, name: "Giulia Bianchi", handle: "giulia.b", initials: "GB", color: "lilac", time: "12 min fa", place: "Bologna", group: "Vita da fuorisede", text: "Qualcuno ha un consiglio per trovare una stanza singola in zona San Donato senza spendere una follia? Budget massimo 450€ 😅", likes: 24, comments: 8, tag: "CASA" },
  { id: 2, name: "Marco Rinaldi", handle: "marco.r", initials: "MR", color: "peach", time: "38 min fa", place: "Torino", group: "Cucina low cost", text: "Cena salva-sessione: pasta, ceci, rosmarino e un filo d’olio. 15 minuti, meno di 2€ e soprattutto una padella sola da lavare. La ricetta è nei commenti 👇", likes: 41, comments: 12, tag: "CUCINA" },
  { id: 3, name: "Sara Conti", handle: "sara.c", initials: "SC", color: "mint", time: "1 ora fa", place: "Padova", group: "Appunti & sessione", text: "Ho creato un piccolo gruppo per ripassare Anatomia insieme questa settimana. Niente ansia, un'ora al giorno e ci aiutiamo a vicenda. Chi si unisce?", likes: 17, comments: 6, tag: "UNIVERSITÀ" },
];

const communities = [
  { icon: "📚", name: "Appunti & sessione", members: "12,4k", color: "lavender" },
  { icon: "🍝", name: "Cucina low cost", members: "8,2k", color: "butter" },
  { icon: "🏠", name: "Casa e coinquilini", members: "6,8k", color: "mint" },
];

const stories = [
  { initials: "LC", name: "Luca", color: "peach" },
  { initials: "AF", name: "Alice", color: "mint" },
  { initials: "GM", name: "Gio", color: "lavender" },
  { initials: "EB", name: "Elena", color: "butter" },
  { initials: "MT", name: "Matteo", color: "sky" },
];

export default function FuorisedeApp() {
  const [active, setActive] = useState("Per te");
  const [posts, setPosts] = useState(initialPosts);
  const [draft, setDraft] = useState("");
  const [showComposer, setShowComposer] = useState(false);
  const [joined, setJoined] = useState<string[]>([]);
  const [city, setCity] = useState("Torino");
  const [saved, setSaved] = useState<number[]>([]);
  const [notice, setNotice] = useState("");

  const visiblePosts = useMemo(() => {
    if (active === "Università") return posts.filter(p => p.tag === "UNIVERSITÀ");
    if (active === "Casa") return posts.filter(p => p.tag === "CASA");
    if (active === "Cucina") return posts.filter(p => p.tag === "CUCINA");
    return posts;
  }, [active, posts]);

  function publish() {
    const value = draft.trim();
    if (!value) return;
    setPosts([{ id: Date.now(), name: "Tu", handle: "tu", initials: "TU", color: "mint", time: "adesso", place: city, group: "La community", text: value, likes: 0, comments: 0, tag: "COMMUNITY" }, ...posts]);
    setDraft("");
    setShowComposer(false);
    setActive("Per te");
    setNotice("Il tuo post è stato aggiunto alla bacheca demo.");
  }

  function toggleLike(id: number) {
    setPosts(old => old.map(p => p.id === id ? { ...p, liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) } : p));
  }

  return <main className="social-app">
    <header className="social-topbar">
      <a className="social-brand" href="#home"><span className="brand-symbol">f<span>.</span></span><span>fuorisede</span></a>
      <label className="global-search"><span>⌕</span><input placeholder="Cerca persone, gruppi, consigli..." aria-label="Cerca" /></label>
      <div className="topbar-right"><button className="icon-button notification" aria-label="Notifiche" onClick={() => setNotice("Non hai nuove notifiche nella demo.")}>♧<i /></button><button className="profile-chip" onClick={() => setNotice("Profilo personale: in arrivo.")}><span className="avatar mint">TU</span><span>Il mio profilo</span><b>⌄</b></button></div>
    </header>

    <div className="social-layout" id="home">
      <aside className="left-sidebar">
        <div className="city-switch"><span>📍</span><div><small>LA TUA CITTÀ</small><select value={city} onChange={e => setCity(e.target.value)} aria-label="Scegli città"><option>Torino</option><option>Bologna</option><option>Milano</option><option>Padova</option><option>Roma</option><option>Napoli</option></select></div><b>⌄</b></div>
        <div className="side-label">IL TUO SPAZIO</div>
        {["Per te", "Università", "Casa", "Cucina"].map((item, i) => <button key={item} className={active === item ? "side-link active" : "side-link"} onClick={() => setActive(item)}><span>{["✦", "📚", "🏠", "🍝"][i]}</span>{item}{item === "Per te" && <i>NEW</i>}</button>)}
        <div className="side-label community-label">LE TUE COMMUNITY <button onClick={() => setNotice("La ricerca delle community sarà disponibile presto.")}>＋</button></div>
        {communities.map(c => <button key={c.name} className="community-link" onClick={() => { setActive(c.name.includes("Appunti") ? "Università" : c.name.includes("Casa") ? "Casa" : "Cucina"); }}><span className={"community-icon " + c.color}>{c.icon}</span><span>{c.name}<small>{c.members} studenti</small></span></button>)}
        <div className="sidebar-bottom"><div className="sidebar-promo"><span>✦</span><b>La vita da fuorisede<br/>si vive meglio insieme.</b><small>Condividi, chiedi, scopri.</small></div><small className="side-legal">Informazioni · Privacy · Regole community</small></div>
      </aside>

      <section className="main-feed">
        <div className="feed-heading"><div><div className="eyebrow-social"><span className="online-dot" /> LA COMMUNITY DEGLI STUDENTI</div><h1>La tua vita <em>fuori sede.</em></h1><p>Idee, dritte e persone che ci sono già passate.</p></div><button className="create-post-top" onClick={() => setShowComposer(true)}>＋ <span>Crea un post</span></button></div>

        <div className="stories-card"><div className="stories-title"><b>Succede tra gli studenti</b><button onClick={() => setNotice("Le storie della community arriveranno presto.")}>Vedi tutti <span>→</span></button></div><div className="stories-row"><button className="story add-story" onClick={() => setNotice("La pubblicazione delle storie arriverà presto.")}><span className="story-ring"><b>＋</b></span><small>La tua storia</small></button>{stories.map(s => <button className="story" key={s.name} onClick={() => setNotice("Storia demo di " + s.name + ".")}><span className="story-ring"><b className={"avatar " + s.color}>{s.initials}</b></span><small>{s.name}</small></button>)}</div></div>

        {showComposer && <div className="composer-card"><div className="composer-head"><span className="avatar mint">TU</span><div><b>A cosa stai pensando?</b><small>Chiedi un consiglio, condividi una dritta o racconta la tua giornata.</small></div><button onClick={() => setShowComposer(false)} aria-label="Chiudi">×</button></div><textarea value={draft} onChange={e => setDraft(e.target.value)} placeholder="Scrivi alla community..." autoFocus /><div className="composer-bottom"><span>🌱 Una community, tante esperienze.</span><button disabled={!draft.trim()} onClick={publish}>Pubblica post <b>→</b></button></div></div>}

        <div className="feed-toolbar"><div className="feed-tabs">{["Per te", "Università", "Casa", "Cucina"].map(t => <button key={t} className={active === t ? "chosen" : ""} onClick={() => setActive(t)}>{t}</button>)}</div><button className="sort-button" onClick={() => setNotice("Stai visualizzando i post più recenti.")}>Recenti⌄</button></div>

        {notice && <div className="notice-bar"><span>✓ {notice}</span><button onClick={() => setNotice("")}>×</button></div>}

        <div className="posts-list">{visiblePosts.length ? visiblePosts.map(post => <article className="post-card" key={post.id}>
          <div className="post-head"><span className={"avatar " + post.color}>{post.initials}</span><div className="post-author"><b>{post.name}</b><small>@{post.handle} · {post.time} · 📍 {post.place}</small></div><button className="more-button" aria-label="Altre opzioni" onClick={() => setNotice("Altre opzioni del post: in arrivo.")}>•••</button></div>
          <div className="post-community"><span>{post.group}</span><i>·</i><span className="post-tag">{post.tag}</span></div>
          <p className="post-copy">{post.text}</p>
          {post.id === 2 && <div className="post-attachment recipe-attachment"><span>🍝</span><div><b>La ricetta salva-cena</b><small>15 minuti · 1,80€ a porzione · facile</small></div><span className="attachment-arrow">↗</span></div>}
          {post.id === 3 && <div className="post-attachment study-attachment"><span>📖</span><div><b>Gruppo studio · Anatomia</b><small>Mercoledì e venerdì · Biblioteca</small></div><span className="attachment-arrow">↗</span></div>}
          <div className="post-stats"><span>💚 {post.likes} persone hanno apprezzato</span><span>{post.comments} commenti</span></div>
          <div className="post-actions"><button className={post.liked ? "liked" : ""} onClick={() => toggleLike(post.id)}>{post.liked ? "💚" : "♡"} <span>Mi piace</span></button><button onClick={() => setNotice("I commenti saranno attivati nella prossima versione.")}>▢ <span>Commenta</span></button><button onClick={() => setSaved(old => old.includes(post.id) ? old.filter(x => x !== post.id) : [...old, post.id])}>{saved.includes(post.id) ? "🔖" : "♧"} <span>{saved.includes(post.id) ? "Salvato" : "Salva"}</span></button><button className="share-action" onClick={() => setNotice("Condivisione disponibile presto.")}>↗ <span>Condividi</span></button></div>
        </article>) : <div className="empty-feed"><span>🌱</span><b>Qui sta per succedere qualcosa.</b><p>Ancora nessun post in questa sezione. Prova a esplorare la community.</p><button onClick={() => setActive("Per te")}>Torna a Per te</button></div>}</div>
        <div className="feed-end">SEI IN BUONA COMPAGNIA <span>✦</span></div>
      </section>

      <aside className="right-sidebar">
        <div className="right-card welcome-card"><div className="welcome-art">✦</div><small>BENVENUTO SU FUORISEDE</small><h3>Qui nessuno<br/>deve arrangiarsi da solo.</h3><p>La community per chi studia, vive e cresce lontano da casa.</p><button onClick={() => setNotice("Registrazione e profili personali: in sviluppo.")}>Entra nella community <span>→</span></button></div>
        <div className="right-card"><div className="right-card-title"><b>🔥 Si parla di</b><button onClick={() => setNotice("Tutti gli argomenti saranno presto esplorabili.")}>Vedi tutti</button></div>{[["# sessione invernale","1.2k post"],["# stanze a Bologna","864 post"],["# ricette sotto 3€","642 post"],["# coinquilini","510 post"]].map(x => <button className="trend-row" key={x[0]} onClick={() => setNotice("Argomento " + x[0] + " selezionato.")}><span><b>{x[0]}</b><small>{x[1]} questa settimana</small></span><i>↗</i></button>)}</div>
        <div className="right-card"><div className="right-card-title"><b>✨ Community da scoprire</b><button onClick={() => setNotice("Esplora community: in arrivo.")}>Esplora</button></div>{communities.map(c => <div className="suggest-row" key={c.name}><span className={"community-icon " + c.color}>{c.icon}</span><span><b>{c.name}</b><small>{c.members} studenti</small></span><button className={joined.includes(c.name) ? "joined" : ""} onClick={() => setJoined(old => old.includes(c.name) ? old.filter(x => x !== c.name) : [...old, c.name])}>{joined.includes(c.name) ? "✓" : "+"}</button></div>)}</div>
        <div className="right-footer">Fuorisede · Un progetto per vivere meglio fuori casa.<br/>Anteprima dimostrativa · Dati e profili di esempio.</div>
      </aside>
    </div>

    <nav className="mobile-nav"><button className="selected" onClick={() => setActive("Per te")}><span>⌂</span>Home</button><button onClick={() => setNotice("Esplora: in arrivo.")}><span>⌕</span>Esplora</button><button className="mobile-create" onClick={() => setShowComposer(true)}><span>＋</span></button><button onClick={() => setActive("Università")}><span>📚</span>Università</button><button onClick={() => setNotice("Profilo personale: in arrivo.")}><span>◉</span>Profilo</button></nav>
  </main>;
}
