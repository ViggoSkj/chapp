import type { Metadata } from "next";
import { Suspense } from "react";
import { SentenceWorkbenchPage } from "../../components/workbench/sentence-workbench";

export const metadata: Metadata = { title: "Translate — Mando" };

async function Translate({ searchParams }: PageProps<"/translate">) {
  const { focus, skill, review, pattern, stage } = await searchParams;
  const uuid = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;
  const entry = typeof focus === "string" && uuid.test(focus) ? focus : undefined;
  const reviewItem = entry && typeof review === "string" && uuid.test(review) ? review : undefined;
  const stageNumber = typeof stage === "string" ? Number(stage) : Number.NaN;
  const patternReview = typeof pattern === "string" && uuid.test(pattern) && Number.isSafeInteger(stageNumber) && stageNumber > 0
    ? { attemptId: pattern, stage: stageNumber } : undefined;
  const kind = skill === "listening" ? "listening" : skill === "writing" ? "reverse" : "reading";
  return <SentenceWorkbenchPage mode="translate" libraryFocus={entry} initialKind={kind} reviewItem={reviewItem} patternReview={patternReview} />;
}

export default function TranslatePage(props: PageProps<"/translate">) {
  return <Suspense fallback={<p role="status">Loading translation practice…</p>}>
    <Translate {...props} />
  </Suspense>;
}
