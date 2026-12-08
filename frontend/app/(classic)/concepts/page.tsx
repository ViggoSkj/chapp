import type { Metadata } from "next";
import { SentenceExercise } from "../../components/sentence-exercise";

export const metadata: Metadata = {
  title: "Concept practice — Mando",
};

export default function Page() {
  return <SentenceExercise conceptPractice />;
}
