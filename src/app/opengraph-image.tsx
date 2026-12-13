import { ImageResponse } from "next/og";

export const alt = "Svolta — Le cose da fare, senza rincorrerle";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#0d1d35", color: "#ffffff", fontFamily: "Arial" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, fontWeight: 800, letterSpacing: -1 }}>
        <span style={{ display: "flex", gap: 5, alignItems: "center", justifyContent: "center", background: "#2869f5", padding: 14, borderRadius: 16 }}>
          <i style={{ width: 7, height: 18, background: "#ffffff", borderRadius: 4 }} />
          <i style={{ width: 7, height: 30, background: "#ffffff", borderRadius: 4 }} />
          <i style={{ width: 7, height: 23, background: "#ffffff", borderRadius: 4 }} />
        </span>
        SVOLTA<span style={{ color: "#83a6ff" }}>.</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ fontSize: 73, fontWeight: 800, lineHeight: 1.05, letterSpacing: -4 }}>Le cose da fare.</div>
        <div style={{ fontSize: 73, fontWeight: 800, lineHeight: 1.05, letterSpacing: -4, color: "#83a6ff" }}>Senza rincorrerle.</div>
        <div style={{ fontSize: 24, color: "#b5c3d8", marginTop: 10 }}>Sanità · Poste · Banche · Servizi pubblici · Casa</div>
      </div>
      <div style={{ fontSize: 16, color: "#8ba8d9", letterSpacing: 2 }}>UN SOLO POSTO PER LE COSE DI OGNI GIORNO</div>
    </div>,
    size
  );
}
