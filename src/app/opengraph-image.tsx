import { ImageResponse } from "next/og";

export const alt = "WorkPilot AI — Assistente AI per professionisti e imprese";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 76, background: "linear-gradient(135deg, #081629 0%, #102c4a 58%, #123d62 100%)", color: "#f4f8ff", fontFamily: "Arial" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{ width: 70, height: 70, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 20, background: "#1d79c2", color: "#ffffff", fontSize: 28, fontWeight: 900, letterSpacing: -2 }}>WP</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          <div style={{ fontSize: 35, fontWeight: 800, letterSpacing: -1 }}>WorkPilot AI</div>
          <div style={{ fontSize: 17, color: "#b8d3e9", letterSpacing: 1 }}>IL TUO SPAZIO PROFESSIONALE</div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 17 }}>
        <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.04, letterSpacing: -2 }}>Il lavoro,</div>
        <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.04, letterSpacing: -2, color: "#75c5ff" }}>con un assistente AI.</div>
        <div style={{ fontSize: 25, color: "#d0e1ef", marginTop: 10 }}>Strumenti dedicati a otto settori professionali.</div>
      </div>
      <div style={{ display: "flex", gap: 12, fontSize: 17, color: "#b8d3e9" }}>
        <span>Sanitario</span><span>·</span><span>Finanziario</span><span>·</span><span>Tecnico</span><span>·</span><span>Legale</span><span>·</span><span>Imprese</span>
      </div>
    </div>,
    size
  );
}
