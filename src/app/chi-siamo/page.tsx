import type { Metadata } from "next";
import PortaleInfoPage from "@/components/portale-info-page";

export const metadata: Metadata = { title: "Chi siamo", description: "Perché esiste Portale Italia e quali strumenti gratuiti offre." };

export default function Page() {
  return <PortaleInfoPage kind="about" />;
}
