"use client";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
export function BackButton({fallbackHref="/"}:{fallbackHref?:string}){
 const router=useRouter();
 const back=()=>{const ref=document.referrer; if(ref&&ref.startsWith(window.location.origin)&&window.history.length>1)router.back();else router.push(fallbackHref);};
 return <button type="button" className="samuel-info-back" onClick={back} aria-label="Torna alla pagina precedente"><span aria-hidden="true">←</span> Indietro</button>;
}
export function EditorialHeader({fallbackHref="/"}:{fallbackHref?:string}){
 const path=usePathname();
 return <header className="samuel-info-header">
  <div className="samuel-info-header-top"><BackButton fallbackHref={fallbackHref}/><Link className="samuel-info-brand" href="/"><span className="samuel-info-brand-mark">PI</span><span>Portale Italia</span></Link><small>STRUMENTI PER LA VITA QUOTIDIANA</small></div>
  <nav aria-label="Navigazione informativa"><Link className={path==="/"?"active":""} href="/" aria-label="Torna alla home principale">Home</Link><Link className={path==="/chi-siamo"?"active":""} href="/chi-siamo">Il progetto</Link><Link className={path.startsWith("/guide")?"active":""} href="/guide">Guide</Link><Link className={path==="/monitora-prezzi"?"active":""} href="/monitora-prezzi">Monitora prezzi</Link><Link className={path==="/fonti"?"active":""} href="/fonti">Fonti e metodo</Link></nav>
 </header>;
}
export function EditorialFooter(){return <footer className="samuel-info-footer"><div><Link href="/" className="samuel-info-footer-brand">Portale Italia</Link><p>Strumenti concreti per vivere meglio il quotidiano.</p></div><nav><Link href="/chi-siamo">Il progetto</Link><Link href="/guide">Guide pratiche</Link><Link href="/monitora-prezzi">Monitora prezzi</Link><Link href="/fonti">Fonti e metodo</Link><Link href="/privacy">Privacy</Link><Link href="/termini">Termini</Link></nav><small>© {new Date().getFullYear()} Portale Italia · Progetto indipendente</small></footer>}
