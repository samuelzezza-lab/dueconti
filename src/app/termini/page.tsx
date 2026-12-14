import type { Metadata } from "next";
import PortaleInfoPage from "@/components/portale-info-page";

export const metadata: Metadata = { title: "Termini di utilizzo", description: "Condizioni preliminari per l'uso gratuito di Portale Italia." };

export default function Page() {
  return <PortaleInfoPage kind="terms" />;
}
