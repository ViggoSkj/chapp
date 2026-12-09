import type { Metadata } from "next";
import { ReviewInbox } from "../../components/workbench/review-inbox";

export const metadata: Metadata = { title: "Review — Mando" };

export default function ReviewPage() {
  return <ReviewInbox />;
}
