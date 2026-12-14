import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://prezzospesa.it"),
  title: "Operator — AI Business Operator",
  description: "Piattaforma dimostrativa per coordinare Clinic Ops, Incasso e Buyer con controllo umano delle operazioni.",
  applicationName: "Operator",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
