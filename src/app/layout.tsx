import "./globals.css";
import type { Metadata, Viewport } from "next";
export const metadata: Metadata = {
  title: { default: "Oscar Study · exam questions from Pre-KG to university", template: "%s · Oscar Study" },
  description: "Free practice questions with worked solutions, difficulty levels and official paper sources for CBSE, ICSE, state boards, JEE, NEET and university. Built for students and AI agents.",
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#181817" }, { media: "(prefers-color-scheme: light)", color: "#fbfaf8" }] };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
