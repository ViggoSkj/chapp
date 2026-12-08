import type { Metadata } from "next";
import { SentenceWorkbenchPage } from "../../components/workbench/sentence-workbench";

export const metadata: Metadata = { title: "Translate — Mando" };

export default function TranslatePage() {
  return <SentenceWorkbenchPage mode="translate" />;
}
