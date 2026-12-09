import type { Metadata } from "next";
import { LibraryPage } from "../../components/workbench/library";

export const metadata: Metadata = { title: "Library — Mando" };

export default function Library() {
  return <LibraryPage />;
}
