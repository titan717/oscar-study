import type { Metadata } from "next";
import { Nav, Foot } from "@/components/Nav";
import { Practice } from "@/components/Practice";
export const metadata: Metadata = { title: "Practice" };
export default function P() { return (<><Nav at="/practice" /><main className="wrap narrow" style={{ paddingTop: 32, paddingBottom: 56 }}><Practice /></main><Foot /></>); }
