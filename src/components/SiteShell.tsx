"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/", label: "Panoramica", icon: "⌂", group: "WORKSPACE" },
  { href: "/#attivita", label: "Attività", icon: "▣", group: "WORKSPACE" },
  { href: "/settori", label: "Settori", icon: "▦", group: "WORKSPACE" },
  { href: "/piattaforma", label: "La piattaforma", icon: "◈", group: "PRODOTTO" },
  { href: "/sicurezza", label: "Sicurezza e controllo", icon: "◇", group: "PRODOTTO" },
];

export default function SiteShell({ children, title, description }: { children: React.ReactNode; title: string; description: string }) {
  const pathname = usePathname();
  return <div className="app-shell">
    <aside className="app-sidebar">
      <Link href="/" className="app-logo"><span className="app-logo-symbol"><i/><i/><i/></span><span>svolta<span>.</span></span></Link>
      <div className="workspace-switch"><span className="workspace-avatar">S</span><span><b>Area personale</b><small>Workspace demo</small></span><span className="switch-chevron">⌄</span></div>
      {["WORKSPACE", "PRODOTTO"].map(group => <div className="side-group" key={group}><div className="side-label">{group}</div>{nav.filter(item => item.group === group).map(item => <Link key={item.href} href={item.href} className={pathname === item.href ? "side-link active" : "side-link"}><span className="side-icon">{item.icon}</span>{item.label}{pathname === item.href && <span className="side-active-dot"/>}</Link>)}</div>)}
      <div className="sidebar-bottom"><div className="help-card"><span className="help-bubble">?</span><b>Hai un'idea o un feedback?</b><p>Stiamo progettando Svolta. Il tuo punto di vista conta.</p><a href="mailto:ciao@prezzospesa.it">Scrivici <span>↗</span></a></div><div className="sidebar-user"><span className="user-avatar">S</span><span><b>Visitatore</b><small>Accesso esplorativo</small></span><span className="user-dots">···</span></div></div>
    </aside>
    <div className="app-main">
      <header className="app-topbar"><div className="breadcrumbs"><span>Workspace</span><b>/</b><strong>{title}</strong></div><div className="topbar-actions"><span className="status-pill"><i/> Progetto in sviluppo</span><button className="topbar-avatar" aria-label="Profilo">S</button></div></header>
      <main className="app-content"><div className="page-heading"><div><div className="page-overline">SVOLTA / WORKSPACE</div><h1>{title}</h1><p>{description}</p></div><span className="preview-chip">ANTEPRIMA PRODOTTO</span></div>{children}<footer className="app-footer"><span>© {new Date().getFullYear()} Svolta</span><span>Un progetto in fase di sviluppo</span><span><a href="/sicurezza">Privacy e controllo</a></span></footer></main>
    </div>
  </div>;
}
