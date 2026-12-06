import { Suspense } from "react";
import { Loading } from "../../../components/ui/kit";
import { mockApi } from "../../../lib/mock/api";
import { EntryView } from "./entry-view";

export function generateStaticParams() {
  return mockApi.libraryMeaningIds().map(id => ({ id }));
}

async function Entry({ params }: { params: PageProps<"/library/[id]">["params"] }) {
  const { id } = await params;
  return <EntryView id={id} />;
}

export default function LibraryEntryPage({ params }: PageProps<"/library/[id]">) {
  return <Suspense fallback={<Loading what="this entry" />}><Entry params={params} /></Suspense>;
}
