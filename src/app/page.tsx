import type { Metadata } from "next";
import StudioFlowApp from "@/components/studioflow-app";

export const metadata: Metadata = {
 title: "StudioFlow — La coda operativa dello studio medico",
 description: "Un unico flusso per messaggi, WhatsApp Business, documenti e attività amministrative dello studio medico.",
 alternates: { canonical: "/" },
 robots: { index: true, follow: true },
};

export default function Home() {
 return <StudioFlowApp />;
}
