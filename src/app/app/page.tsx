import { redirect } from "next/navigation";
import FuorisedeApp from "@/components/fuorisede-app";

export const metadata = {
  title: "Area strumenti",
  robots: { index: false, follow: false },
};

type AppPageProps = {
  searchParams: Promise<{ pathway?: string; section?: string }>;
};

export default async function AppPage({ searchParams }: AppPageProps) {
  const params = await searchParams;
  if (!params.pathway && !params.section) redirect("/");
  return <FuorisedeApp />;
}
