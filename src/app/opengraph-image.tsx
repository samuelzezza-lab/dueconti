import { ImageResponse } from "next/og";

export const alt = "Rimborso24 — Rimborsi, visite e appuntamenti";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 76, background: "#f4f8fb", color: "#102d48", fontFamily: "Arial" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 34, fontWeight: 800, letterSpacing: -1 }}>
        <span style={{ width: 64, height: 64, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 18, background: "#1769aa", color: "#ffffff" }}>R24</span>
        Rimborso24
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 15 }}>
        <div style={{ fontSize: 66, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3 }}>Rimborsi, visite</div>
        <div style={{ fontSize: 66, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3, color: "#1769aa" }}>e appuntamenti.</div>
        <div style={{ fontSize: 25, color: "#65798a", marginTop: 10 }}>Strumenti gratuiti · Informazioni trasparenti</div>
      </div>
      <div style={{ fontSize: 17, color: "#8795a8", letterSpacing: 2 }}>PREZZOSPESA.IT · RIMBORSO24</div>
    </div>,
    size
  );
}
