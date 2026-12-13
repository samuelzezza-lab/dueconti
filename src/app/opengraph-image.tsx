import { ImageResponse } from "next/og";

export const alt = "TracciaHR — Le decisioni restano umane";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 76, background: "#ffffff", color: "#17243a", fontFamily: "Arial" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 34, fontWeight: 800, letterSpacing: -1 }}>
        <span style={{ width: 54, height: 54, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 16, background: "#2768e8", color: "#ffffff" }}>T</span>
        traccia<span style={{ color: "#2768e8" }}>HR</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ fontSize: 70, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3 }}>Le decisioni restano</div>
        <div style={{ fontSize: 70, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3, color: "#2768e8" }}>umane.</div>
        <div style={{ fontSize: 25, color: "#65758c", marginTop: 10 }}>Registro operativo per l'AI nei processi di selezione.</div>
      </div>
      <div style={{ fontSize: 17, color: "#8795a8", letterSpacing: 2 }}>TRACCIABILITÀ · SUPERVISIONE · EVIDENZE</div>
    </div>,
    size
  );
}
