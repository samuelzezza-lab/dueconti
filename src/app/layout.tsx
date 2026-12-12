import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nuovo progetto",
  description: "",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="it">
      <body style={{ margin: 0, minHeight: "100vh", background: "#fff" }}>{children}</body>
    </html>
  );
}
