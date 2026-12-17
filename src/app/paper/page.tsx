import type { Metadata } from "next";
import { Nav, Foot } from "@/components/Nav";
import { PaperMode } from "@/components/PaperMode";
import { meta } from "@/lib/data";
export const metadata: Metadata = { title: "Paper mode", description: "Timed ICSE and ISC papers in the CISCE specimen pattern, with section marks, solutions and a score breakdown." };
export default function P() {
  const m = meta(); const subjects = Object.fromEntries(Object.entries(m.levels).map(([l, v]) => [l, Object.entries(v.subjects).filter(([, c]) => c >= 12).sort((a, b) => b[1] - a[1]).map(([s]) => s)]));
  return (<><Nav at="/paper" /><main className="wrap narrow" style={{ paddingTop: 36, paddingBottom: 56 }}><PaperMode subjects={subjects} /></main><Foot at="/paper" /></>);
}
