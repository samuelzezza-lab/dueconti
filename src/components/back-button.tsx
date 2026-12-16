"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export default function BackButton() {
  const pathname = usePathname();
  const router = useRouter();
  const previousPath = useRef<string | null>(null);
  const [canGoBack, setCanGoBack] = useState(false);

  useEffect(() => {
    if (pathname === "/") {
      previousPath.current = pathname;
      setCanGoBack(false);
      return;
    }

    const navigatedInsideApp = previousPath.current !== null && previousPath.current !== pathname;
    const referrerIsInternal = (() => {
      try {
        return Boolean(document.referrer) && new URL(document.referrer).origin === window.location.origin;
      } catch {
        return false;
      }
    })();

    if (navigatedInsideApp || (referrerIsInternal && window.history.length > 1)) {
      setCanGoBack(true);
    } else {
      setCanGoBack(false);
    }

    previousPath.current = pathname;
  }, [pathname]);

  if (!canGoBack || pathname === "/" || ["/chi-siamo", "/fonti", "/privacy", "/termini", "/security"].includes(pathname) || pathname === "/guide" || pathname.startsWith("/guide/") || pathname.startsWith("/quiz-universitari/")) return null;

  const goBack = () => {
    if (canGoBack && window.history.length > 1) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  return (
    <button type="button" className="pi-fixed-back" onClick={goBack} aria-label="Torna alla pagina precedente">
      <span aria-hidden="true">←</span> Indietro
    </button>
  );
}
