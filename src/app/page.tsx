import type { Metadata } from "next";
import ClinicPulseApp from "@/components/clinicpulse-app";

export const metadata: Metadata = {
  title: "ClinicPulse — Istruzioni mediche chiare, in un solo piano",
  description: "Lo studio trasforma documenti cartacei in un piano operativo semplice, verificato dal medico e condivisibile con il paziente.",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
};

export default function Home() {
  return <main><ClinicPulseApp /></main>;
}
