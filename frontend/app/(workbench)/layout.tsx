import { Suspense } from "react";
import { Sidebar } from "../components/sidebar";
import { XpProvider } from "../components/xp";

// Workbench shell from the board: sidebar with navigation and the level card,
// then the page's main column (and its own right rail). Each page renders its
// corner assistant with that page's context.
export default function WorkbenchLayout({ children }: { children: React.ReactNode }) {
  return <XpProvider>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <div className="app">
      <div className="shell">
        <Suspense fallback={<aside className="sb" />}><Sidebar /></Suspense>
        <div className="content">
          <main id="main-content" className="main" style={{ maxWidth: 1240 }}>{children}</main>
        </div>
      </div>
    </div>
  </XpProvider>;
}
