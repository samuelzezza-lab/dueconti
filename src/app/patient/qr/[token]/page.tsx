import type { Metadata } from "next";
import PatientQrPortal from "@/app/patient-qr-portal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Messaggio dello studio | Sanità360",
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export default async function PatientQrTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <PatientQrPortal token={token} />;
}
