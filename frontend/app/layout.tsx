import type { Metadata } from "next";
import { Geist, Geist_Mono, Rubik, Noto_Sans_SC } from "next/font/google";
import "./globals.css";
// Trial: Playground theme. Delete this import and the two fonts below to revert.
import "./theme-playground.css";
import { AccountProvider } from "./components/account";
import { LearningSupportProvider } from "./components/learning-support";
import { Workspace } from "./components/workspace";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const rubik = Rubik({ variable: "--font-rubik", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
const notoSc = Noto_Sans_SC({ variable: "--font-noto-sc", weight: ["400", "500", "700"], preload: false });

export const metadata: Metadata = {
  title: "Mando — Your Mandarin journey",
  description: "A personal space to learn Mandarin, explore your vocabulary, and see your progress. A little better, every day.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${rubik.variable} ${notoSc.variable} h-full antialiased`}
    >
      <body><a className="skip-link" href="#main-content">Skip to content</a><AccountProvider><LearningSupportProvider><Workspace>{children}</Workspace></LearningSupportProvider></AccountProvider></body>
    </html>
  );
}
