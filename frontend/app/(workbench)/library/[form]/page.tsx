import type { Metadata } from "next";
import { Suspense } from "react";
import { CharacterPage } from "../../../components/workbench/character";

export const metadata: Metadata = { title: "Library entry — Mando" };

// The Workbench layout reads the pathname outside Suspense. A sample param lets
// Next.js prerender and validate the route; other forms render on first request.
export function generateStaticParams() {
  return [{ form: "还" }];
}

function decode(value: string) {
  try { return decodeURIComponent(value); } catch { return value; }
}

// Params and search params are request data, so they are read inside Suspense.
async function Entry({ params, searchParams }: PageProps<"/library/[form]">) {
  const { form } = await params;
  const { use } = await searchParams;
  return <CharacterPage form={decode(form).trim()} initialUse={typeof use === "string" ? use : undefined} />;
}

export default function LibraryEntry(props: PageProps<"/library/[form]">) {
  return <Suspense fallback={<section className="card" style={{ padding: 28 }} aria-busy="true"><p className="small muted">Loading this entry…</p></section>}>
    <Entry {...props} />
  </Suspense>;
}
