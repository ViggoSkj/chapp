import type { Metadata } from "next";
import { StudyWorkspace } from "../../components/study-workspace";

export const metadata: Metadata = { title: "Study workspace — Mando" };

export default function Page() {
  return <StudyWorkspace />;
}
