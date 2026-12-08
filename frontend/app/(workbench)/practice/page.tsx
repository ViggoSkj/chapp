import type { Metadata } from "next";
import { SentenceWorkbenchPage } from "../../components/workbench/sentence-workbench";

export const metadata: Metadata = { title: "Daily Q&A — Mando" };

export default function DailyPracticePage() {
  return <SentenceWorkbenchPage mode="daily" />;
}
