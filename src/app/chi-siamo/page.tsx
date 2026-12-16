import type { Metadata } from "next";
import PortaleInfoPage from "@/components/portale-info-page";

export const metadata: Metadata = { title: "Chi siamo", description: "Perché esiste Portale Italia e quali strumenti gratuiti offre.", alternates: { canonical: "https://prezzospesa.it/chi-siamo" } };

export default function Page() {
  return <PortaleInfoPage kind="about" />;
}
