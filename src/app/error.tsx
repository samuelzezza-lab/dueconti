"use client";

import { useEffect } from "react";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { /* Deliberately do not log error details or user data. */ }, []);
  return (
    <main style={{ minHeight: "60vh", display: "grid", placeContent: "center", padding: 24, textAlign: "center" }}>
      <h1>Qualcosa non ha funzionato</h1>
      <p>La pagina ha incontrato un problema temporaneo. Riprova senza perdere la navigazione.</p>
      <button onClick={() => reset()} style={{ padding: "12px 20px", cursor: "pointer" }}>Riprova</button>
      <a href="/" style={{ marginTop: 16 }}>Torna alla home</a>
    </main>
  );
}
