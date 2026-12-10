import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Fuorisede — La vita fuori casa, più semplice";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#f1f6ed", color: "#17231e", fontFamily: "Arial" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, fontWeight: 800, letterSpacing: -1 }}>
        <span style={{ display: "flex", gap: 5, alignItems: "center", background: "#1d6b45", padding: 14, borderRadius: 16 }}>
          <i style={{ width: 7, height: 20, background: "#e8f5d6", borderRadius: 4 }} />
          <i style={{ width: 7, height: 32, background: "#e8f5d6", borderRadius: 4 }} />
          <i style={{ width: 7, height: 25, background: "#e8f5d6", borderRadius: 4 }} />
        </span>
        FUORISEDE<span style={{ color: "#65a56f" }}>.</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ fontSize: 78, fontWeight: 800, lineHeight: 1, letterSpacing: -5 }}>Fuori casa.</div>
        <div style={{ fontSize: 78, fontWeight: 800, lineHeight: 1, letterSpacing: -5, color: "#28734b" }}>Mai da solo.</div>
        <div style={{ fontSize: 25, color: "#657369", marginTop: 10 }}>Università · Spesa · Cucina · Casa</div>
      </div>
      <div style={{ fontSize: 17, color: "#718375", letterSpacing: 2 }}>LA VITA FUORI CASA, PIÙ SEMPLICE</div>
    </div>,
    size
  );
}
