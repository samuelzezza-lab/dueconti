import { ImageResponse } from "next/og";

export const alt = "Sanità360 — Il lavoro sanitario, più semplice";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{
      width: "100%", height: "100%", display: "flex", flexDirection: "column",
      justifyContent: "space-between", padding: "68px 76px",
      background: "linear-gradient(135deg, #10283d 0%, #173f58 62%, #176f78 100%)",
      color: "#ffffff", fontFamily: "Arial, sans-serif",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div style={{
          width: 62, height: 62, borderRadius: 18, background: "#27aa9b",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 44, fontWeight: 800, color: "#ffffff",
        }}>+</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: 1 }}>SANITÀ360</div>
          <div style={{ fontSize: 17, color: "#b9d8df" }}>IL TUO SPAZIO DI LAVORO SANITARIO</div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 920 }}>
        <div style={{ fontSize: 66, lineHeight: 1.08, fontWeight: 800 }}>
          Meno attività ripetitive. Più tempo per le persone.
        </div>
        <div style={{ fontSize: 27, lineHeight: 1.35, color: "#d1e5e9" }}>
          Documenti, pratiche, traduzioni e agenda in un unico ambiente di lavoro.
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 19, color: "#b9d8df" }}>
        <div style={{ width: 9, height: 9, borderRadius: 9, background: "#56d5bf" }} />
        Strumenti di supporto per professionisti e organizzazioni sanitarie
      </div>
    </div>,
    size,
  );
}
