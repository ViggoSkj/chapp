import type { Metadata } from "next";
import { Suspense } from "react";
import "../play.css";
import "../app.css";
import "../workbench.css";
import { AccountProvider } from "../components/account";
import { LearningSupportProvider } from "../components/learning-support";
import { UsageObserver } from "../components/usage-observer";
import { WorkbenchSidebar } from "../components/workbench/sidebar";
import { LiveXpProvider } from "../components/workbench/xp";

export const metadata: Metadata = {
  title: "Mando — Your Mandarin journey",
  description: "A personal space to learn Mandarin, explore your vocabulary, and see your progress.",
};

// Fonts are loaded by family name because play.css (shared with the design
// board) refers to them that way, and the reading fonts rotate per sentence.
const fonts = "https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700;800&family=Noto+Sans+SC:wght@300;400;500;700;900&family=Noto+Serif+SC:wght@300;900&family=Ma+Shan+Zheng&family=Long+Cang&display=swap";

// Root layout for pages already moved to the Workbench design. Pages still on
// the old design live under app/(classic) with their own root layout, so their
// stylesheets never mix (moving between the two groups is a full page load).
export default function WorkbenchLayout({ children }: LayoutProps<"/">) {
  return <html lang="en">
    <head>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={fonts} />
    </head>
    <body>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <AccountProvider><LiveXpProvider><LearningSupportProvider look="workbench">
        <UsageObserver />
        <div className="app">
          <div className="shell">
            <Suspense fallback={<aside className="sb" />}><WorkbenchSidebar /></Suspense>
            <div className="content">
              <main id="main-content" className="main" style={{ maxWidth: 1240 }}>{children}</main>
            </div>
          </div>
        </div>
      </LearningSupportProvider></LiveXpProvider></AccountProvider>
    </body>
  </html>;
}
