import { Suspense } from "react";
import { Loading } from "../../../components/ui/kit";
import { mockApi } from "../../../lib/mock/api";
import { EntryView } from "./entry-view";

export function generateStaticParams() {
  return mockApi.libraryMeaningIds().map(id => ({ id }));
}

async function Entry({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EntryView id={id} />;
}

export default function LibraryEntryPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<Loading what="this entry" />}><Entry params={params} /></Suspense>;
}
