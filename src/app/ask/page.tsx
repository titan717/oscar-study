import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { AskThread } from "@/components/AskThread";
export const metadata: Metadata = { title: "Ask Chalk", description: "Ask an ICSE or ISC question, or attach a photo or PDF of one, and get a step by step answer." };
export default function P() { return (<><Nav at="/ask" /><main><AskThread /></main></>); }
