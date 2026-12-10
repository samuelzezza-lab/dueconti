"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const INTERNAL_BACK_KEY = "samuel-internal-navigation-v1";

export default function BackButton() {
  const pathname = usePathname();
  const router = useRouter();
  const [canGoBack, setCanGoBack] = useState(false);

  useEffect(() => {
    if (pathname === "/") {
      setCanGoBack(false);
      return;
    }

    const markInternalNavigation = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin === window.location.origin && destination.pathname !== window.location.pathname) {
        try { sessionStorage.setItem(INTERNAL_BACK_KEY, "1"); } catch {}
      }
    };

    document.addEventListener("click", markInternalNavigation, true);
    const referrerIsInternal = (() => {
      try { return !!document.referrer && new URL(document.referrer).origin === window.location.origin; }
      catch { return false; }
    })();
    let marked = false;
    try { marked = sessionStorage.getItem(INTERNAL_BACK_KEY) === "1"; } catch {}
    setCanGoBack(window.history.length > 1 && (referrerIsInternal || marked));

    return () => document.removeEventListener("click", markInternalNavigation, true);
  }, [pathname]);

  if (pathname === "/") return null;

  const goBack = () => {
    if (canGoBack && window.history.length > 1) {
      try { sessionStorage.removeItem(INTERNAL_BACK_KEY); } catch {}
      router.back();
    } else {
      router.push("/");
    }
  };

  return (
    <button type="button" className="samuel-fixed-back" onClick={goBack} aria-label="Torna alla pagina precedente">
      <span aria-hidden="true">←</span> Indietro
    </button>
  );
}
