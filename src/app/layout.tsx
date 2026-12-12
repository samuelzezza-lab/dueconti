import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ClinicPulse — Operations per poliambulatori",
  description: "Recupera le chiamate perse, organizza le richieste e riempi gli slot liberi della segreteria.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="it">
      <body style={{ margin: 0, minHeight: "100vh", background: "#f5f7fa" }}>{children}</body>
    </html>
  );
}
