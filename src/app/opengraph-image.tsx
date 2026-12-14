import { ImageResponse } from "next/og";

export const alt = "Portale Italia — Rimborsi, prenotazioni, monitoraggio prezzi e offerte spesa";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 76, background: "#f5f8fd", color: "#102744", fontFamily: "Arial" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 34, fontWeight: 800, letterSpacing: -1 }}>
        <span style={{ width: 64, height: 64, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 18, background: "#1f5ed1", color: "#ffffff" }}>PI</span>
        Portale Italia
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 15 }}>
        <div style={{ fontSize: 66, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3 }}>Un aiuto concreto,</div>
        <div style={{ fontSize: 66, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3, color: "#2868d6" }}>gratuito, ogni giorno.</div>
        <div style={{ fontSize: 25, color: "#111111", marginTop: 10 }}>Rimborsi · Prenotazioni · Monitoraggio prezzi · Offerte spesa</div>
      </div>
      <div style={{ fontSize: 17, color: "#111111", letterSpacing: 2 }}>PREZZOSPESA.IT · PORTALE ITALIA</div>
    </div>,
    size
  );
}
