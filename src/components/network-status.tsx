"use client";

import { useEffect, useState } from "react";

export default function NetworkStatus() {
  const [online, setOnline] = useState(true);
  const [known, setKnown] = useState(false);

  useEffect(() => {
    const update = () => { setOnline(navigator.onLine); setKnown(true); };
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!known || online) return null;
  return (
    <div role="status" aria-live="polite" style={{ position: "fixed", zIndex: 10000, inset: "0 0 auto", padding: "10px 16px", textAlign: "center", background: "#7f1d1d", color: "#fff", fontSize: 14, fontWeight: 600 }}>
      Connessione assente. Alcune funzioni potrebbero non essere disponibili.
    </div>
  );
}
