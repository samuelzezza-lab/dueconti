import type { Metadata } from "next";
import PatientQrPortal from "@/app/patient-qr-portal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Messaggio dello studio | Sanità360",
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export default function PatientQrSessionPage() {
  return <PatientQrPortal token={null} />;
}
