import type { Metadata } from "next";
import { Nav, Foot } from "@/components/Nav";
import { Practice } from "@/components/Practice";
import { meta } from "@/lib/data";
export const metadata: Metadata = { title: "Practise", description: "Ten-question ICSE and ISC practice sets with worked solutions, a daily goal and a streak." };
export default function P() {
  const m = meta(); const subjects = Object.fromEntries(Object.entries(m.levels).map(([l, v]) => [l, Object.entries(v.subjects).sort((a, b) => b[1] - a[1]).map(([s]) => s)]));
  return (<><Nav at="/practice" /><main className="wrap narrow" style={{ paddingTop: 36, paddingBottom: 56 }}><Practice subjects={subjects} /></main><Foot at="/practice" /></>);
}
