import type { Metadata } from "next";
import "./play.css";
import "./app.css";

export const metadata: Metadata = {
  title: "Mando — Your Mandarin journey",
  description: "A personal space to learn Mandarin, explore your library, and see your progress.",
};

// Fonts are loaded by family name because play.css (shared with the design
// board) refers to them that way, and the reading fonts rotate per sentence.
const fonts = "https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700;800&family=Noto+Sans+SC:wght@300;400;500;700;900&family=Noto+Serif+SC:wght@300;900&family=Ma+Shan+Zheng&family=Long+Cang&display=swap";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={fonts} />
      </head>
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
