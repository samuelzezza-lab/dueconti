import type { Metadata } from "next";
import StudioFlowApp from "@/components/studioflow-app";

export const metadata: Metadata = {
 title: "StudioFlow — Prepara ogni visita, senza passaggi dimenticati",
 description: "Controlla documenti, conferme e attività prima di ogni appuntamento. StudioFlow aiuta gli studi medici a preparare le visite senza sostituire il gestionale.",
 alternates: { canonical: "/" },
 robots: { index: true, follow: true },
};

export default function Home() {
 return <StudioFlowApp />;
}
