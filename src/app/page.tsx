export default function HomePage() {
  return (
    <main style={{ width: "100%", minHeight: "100svh", height: "100svh", overflow: "hidden" }}>
      <iframe
        title="Rimborso24 — Rimborsi, confronto visite e appuntamenti"
        src="/rimborso24.html"
        loading="eager"
        referrerPolicy="strict-origin-when-cross-origin"
        style={{ display: "block", width: "100%", height: "100%", border: 0 }}
      />
    </main>
  );
}
