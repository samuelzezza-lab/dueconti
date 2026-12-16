import QuizUniversitari from "@/components/quiz-universitari";

export const metadata = {
  title: "Simulazione esame universitario | Samuel",
  description: "Svolgi la simulazione d’esame universitario a tempo.",
};

export default function UniversityExamPage() {
  return <QuizUniversitari examMode />;
}
