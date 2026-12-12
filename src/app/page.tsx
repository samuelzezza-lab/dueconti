import type { Metadata } from "next";
import StudioFlowApp from "@/components/studioflow-app";

export const metadata: Metadata = {
 title: "StudioFlow — La coda operativa dello studio medico",
 description: "Organizza le richieste dei pazienti, assegna responsabilità e tieni sotto controllo le attività amministrative dello studio.",
 alternates: { canonical: "/" },
 robots: { index: true, follow: true },
};

export default function Home() {
 return <StudioFlowApp />;
}
