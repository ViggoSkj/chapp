import { Suspense } from "react";
import { Loading } from "../../../../components/ui/kit";
import { mockApi } from "../../../../lib/mock/api";
import { FocusView } from "./focus-view";

export function generateStaticParams() {
  return mockApi.libraryMeaningIds().map(id => ({ id }));
}

async function Focus({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FocusView id={id} />;
}

export default function PracticeThisUsePage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<Loading what="this use" />}><Focus params={params} /></Suspense>;
}
