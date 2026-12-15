import type { Metadata } from "next";
import PortaleInfoPage from "@/components/portale-info-page";

export const metadata: Metadata = { title: "Termini di utilizzo", description: "Condizioni di utilizzo degli strumenti gratuiti di Portale Italia.", alternates: { canonical: "https://prezzospesa.it/termini" } };

export default function Page() {
  return <PortaleInfoPage kind="terms" />;
}
