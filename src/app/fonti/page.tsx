import type { Metadata } from "next";
import PortaleInfoPage from "@/components/portale-info-page";

export const metadata: Metadata = { title: "Fonti e metodo", description: "Fonti dei dati, limiti e metodo di ricerca di Portale Italia.", alternates: { canonical: "https://prezzospesa.it/fonti" } };

export default function Page() {
  return <PortaleInfoPage kind="sources" />;
}
