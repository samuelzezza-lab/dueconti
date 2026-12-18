import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://prezzospesa.it"),
  title: "WorkPilot AI — Assistente AI per professionisti e imprese",
  description: "Un unico spazio di lavoro con assistenti e strumenti AI dedicati a otto settori professionali, per organizzare attività, documenti e lavoro quotidiano.",
  applicationName: "WorkPilot AI",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
