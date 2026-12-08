import type { Metadata } from "next";
import { Roadmap } from "../../components/roadmap";

export const metadata: Metadata = { title: "Learning roadmap — Mando" };
export default function Page() {
  return <Roadmap />;
}
