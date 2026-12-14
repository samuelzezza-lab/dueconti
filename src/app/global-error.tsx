"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="it">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeContent: "center", padding: 24, textAlign: "center", fontFamily: "system-ui, sans-serif" }}>
        <main>
          <h1>Portale Italia è momentaneamente non disponibile</h1>
          <p>Si è verificato un errore. Puoi riprovare o tornare alla home.</p>
          <button onClick={() => reset()} style={{ padding: "12px 20px", cursor: "pointer" }}>Riprova</button>
          <p><a href="/">Torna alla home</a></p>
        </main>
      </body>
    </html>
  );
}
