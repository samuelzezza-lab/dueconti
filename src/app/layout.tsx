import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Flusso — Il lavoro, sempre sotto controllo",
  description: "Assistente operativo AI, agenda intelligente e preparazione appuntamenti per professionisti e imprese.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="it">
      <body style={{ margin: 0, minHeight: "100vh", background: "#f4f7fa" }}>{children}</body>
    </html>
  );
}
