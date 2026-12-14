import type { Metadata } from "next";
import PortaleInfoPage from "@/components/portale-info-page";

export const metadata: Metadata = { title: "Privacy", description: "Informativa preliminare sui dati trattati da Portale Italia." };

export default function Page() {
  return <PortaleInfoPage kind="privacy" />;
}
