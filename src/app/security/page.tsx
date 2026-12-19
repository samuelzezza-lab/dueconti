import { redirect } from "next/navigation";

export default function LegacySecurityRoute() {
  redirect("/privacy");
}
