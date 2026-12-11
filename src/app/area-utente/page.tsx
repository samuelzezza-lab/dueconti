import type { Metadata } from "next";
import UserAccount from "@/components/user-account";

export const metadata: Metadata = {
  title: "Area utente",
  description: "Gestisci il tuo account Samuel, il profilo e la sicurezza.",
};

export default function AccountPage() {
  return <UserAccount />;
}
