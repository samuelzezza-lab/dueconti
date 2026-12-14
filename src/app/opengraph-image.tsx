import { ImageResponse } from "next/og";

export const alt = "Operator — Il lavoro operativo, sotto il tuo controllo";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 76, background: "#f6f8fb", color: "#172b42", fontFamily: "Arial" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 34, fontWeight: 800, letterSpacing: -1 }}>
        <span style={{ width: 58, height: 58, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 17, background: "#2768d9", color: "#ffffff" }}>O</span>
        operator<span style={{ color: "#2768d9" }}>.</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3 }}>Il lavoro operativo,</div>
        <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3, color: "#2768d9" }}>sotto il tuo controllo.</div>
        <div style={{ fontSize: 25, color: "#65758c", marginTop: 10 }}>Checklist · Incassi · Acquisti</div>
      </div>
      <div style={{ fontSize: 17, color: "#8795a8", letterSpacing: 2 }}>UN SOLO WORKSPACE · CONTROLLO UMANO</div>
    </div>,
    size
  );
}
