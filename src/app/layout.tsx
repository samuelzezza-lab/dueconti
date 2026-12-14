import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Operator — AI Business Operator",
  description: "Workspace operativo aziendale per coordinare attività, back office, incassi e acquisti con controllo umano.",
  applicationName: "Operator",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
