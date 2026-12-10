import { ImageResponse } from "next/og";
export const runtime = "edge";
export const alt = "FARO — Controllo operativo per agenti AI";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#081321", color: "#ffffff", fontFamily: "Arial" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, fontWeight: 800, letterSpacing: 4 }}><span style={{ display: "flex", gap: 5, alignItems: "center" }}><i style={{ width: 7, height: 20, background: "#c6f36b", borderRadius: 4 }}/><i style={{ width: 7, height: 32, background: "#c6f36b", borderRadius: 4 }}/><i style={{ width: 7, height: 25, background: "#c6f36b", borderRadius: 4 }}/></span> FARO <span style={{ color: "#9bacc0", fontSize: 13, letterSpacing: 3, marginLeft: 8 }}>AI CONTROL LAYER</span></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.02, letterSpacing: -4 }}>Lascia agire l’AI.</div>
        <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.02, letterSpacing: -4, color: "#c6f36b" }}>Non alla cieca.</div>
        <div style={{ fontSize: 24, color: "#aab8c9", marginTop: 10 }}>Permessi · Approvazioni umane · Audit trail</div>
      </div>
      <div style={{ fontSize: 16, color: "#8294aa", letterSpacing: 2 }}>CONTROLLO OPERATIVO PER AGENTI AI</div>
    </div>, size
  );
}
