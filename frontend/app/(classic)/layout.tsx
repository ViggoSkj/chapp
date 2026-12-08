import type { Metadata } from "next";
import "../globals.css";
import "../theme-playground.css";
import { AccountProvider } from "../components/account";
import { LearningSupportProvider } from "../components/learning-support";
import { Workspace } from "../components/workspace";

export const metadata: Metadata = {
  title: "Mando — Your Mandarin journey",
  description: "A personal space to learn Mandarin, explore your vocabulary, and see your progress. A little better, every day.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body><a className="skip-link" href="#main-content">Skip to content</a><AccountProvider><LearningSupportProvider><Workspace>{children}</Workspace></LearningSupportProvider></AccountProvider></body>
    </html>
  );
}
