import type { Metadata } from "next";
import PortaleInfoPage from "@/components/portale-info-page";

export const metadata: Metadata = { title: "Privacy", description: "Informativa privacy sui dati trattati e sui servizi utilizzati da Portale Italia.", alternates: { canonical: "https://prezzospesa.it/privacy" } };

export default function Page() {
  return <PortaleInfoPage kind="privacy" />;
}
