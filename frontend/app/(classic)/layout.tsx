import type { Metadata } from "next";
import "../globals.css";
import "../theme-playground.css";
import "../classic-shell.css";
import { AccountProvider } from "../components/account";
import { LearningSupportProvider } from "../components/learning-support";
import { LiveXpProvider } from "../components/workbench/xp";
import { Workspace } from "../components/workspace";

export const metadata: Metadata = {
  title: "Mando — Your Mandarin journey",
  description: "A personal space to learn Mandarin, explore your vocabulary, and see your progress. A little better, every day.",
};

// Same families the Workbench layout loads, so the shared sidebar looks identical.
const fonts = "https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700;800&family=Noto+Sans+SC:wght@300;400;500;700;900&display=swap";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={fonts} />
      </head>
      <body><a className="skip-link" href="#main-content">Skip to content</a><AccountProvider><LiveXpProvider><LearningSupportProvider><Workspace>{children}</Workspace></LearningSupportProvider></LiveXpProvider></AccountProvider></body>
    </html>
  );
}
