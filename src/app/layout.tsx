import "katex/dist/katex.min.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Inter, Newsreader } from "next/font/google";
const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const serif = Newsreader({ subsets: ["latin"], variable: "--font-serif", display: "swap", style: ["normal", "italic"], weight: ["400", "500"] });
export const metadata: Metadata = {
  metadataBase: new URL("https://chalk-study.vercel.app"),
  title: { default: "Chalk · ICSE and ISC practice, papers and solutions", template: "%s · Chalk" },
  description: "Free ICSE and ISC practice for Classes 1 to 12: timed specimen-style papers, worked solutions, streaks and a tutor that reads a photo of your question.",
  icons: { icon: "/icon.svg" },
  openGraph: { title: "Chalk", description: "Practise ICSE the way the paper is set.", siteName: "Chalk", type: "website" },
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#181817" }, { media: "(prefers-color-scheme: light)", color: "#fbfaf7" }] };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en-IN" className={`${sans.variable} ${serif.variable}`}><body>{children}</body></html>;
}
