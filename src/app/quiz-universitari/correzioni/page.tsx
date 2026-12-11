import QuizUniversitari from "@/components/quiz-universitari";

export const metadata = {
  title: "Correzione esame universitario | Samuel",
  description: "Controlla le risposte e rivedi le spiegazioni della simulazione.",
};

export default function UniversityExamReviewPage() {
  return <QuizUniversitari reviewMode />;
}
