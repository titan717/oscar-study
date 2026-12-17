import type { Metadata } from "next";
import { Nav, Foot } from "@/components/Nav";
export const metadata: Metadata = { title: "API for apps and AI agents" };
const B = "https://oscar-study.vercel.app";
const EP: [string, string, string][] = [
  ["GET /api/search", "q, level, subject, difficulty, exam, board, type, limit (≤100), offset, answers=0 to hide answers", `${B}/api/search?q=quadratic&level=10&limit=5`],
  ["GET /api/questions/:id", "One question with its solution, source and related questions", `${B}/api/questions/10-…`],
  ["GET /api/practice", "level, subjects (comma separated), difficulty, n (≤30), seed for a repeatable set", `${B}/api/practice?level=12&subjects=Physics&n=10`],
  ["GET /api/sources", "level, board, state, exam. Official paper and syllabus links", `${B}/api/sources?level=10&board=CBSE`],
  ["GET /api/meta", "Counts per level, subject and difficulty, plus the level and exam lists", `${B}/api/meta`],
];
export default function Dev() {
  return (
    <><Nav at="/developers" />
      <main className="wrap narrow" style={{ paddingTop: 36, paddingBottom: 56 }}>
        <h1 style={{ fontSize: 34, letterSpacing: "-0.03em", margin: "0 0 8px" }}>API for apps and AI agents</h1>
        <p style={{ color: "var(--muted)", margin: "0 0 26px" }}>Free, no key, CORS open. People get 900 requests a minute per network; agents that identify themselves with a <code>User-Agent</code> containing “agent” or “bot”, or an <code>x-agent</code> header, get 6,000. Every response carries <code>X-RateLimit-Remaining</code>.</p>
        {EP.map(([e, d, ex]) => (<div key={e} className="card" style={{ marginBottom: 10 }}><h3 style={{ fontFamily: "var(--mono)", fontSize: 14 }}>{e}</h3><p className="meta" style={{ margin: "4px 0 10px" }}>{d}</p><pre style={{ margin: 0 }}>{`curl "${ex}"`}</pre></div>))}
        <h2 style={{ fontSize: 18, margin: "32px 0 10px" }}>Question shape</h2>
        <pre>{`{
  "id": "10-3f2a9c1b7e", "level": "10", "subject": "Maths", "topic": "Quadratic equations",
  "type": "mcq", "difficulty": "medium", "marks": 3,
  "q": "Find the roots of x² − 5x + 6 = 0.", "options": ["2 and 3", "-3 and -2", "…"],
  "answer": "2 and 3", "solution": "Find two numbers with product 6 and sum 5…",
  "boards": ["CBSE", "ICSE / ISC", "State board"], "exams": ["cbse-board"],
  "source": { "kind": "generated", "name": "Oscar Study practice set, quadratic equations", "ref": "NCERT Mathematics, Class 10, Chapter 4" }
}`}</pre>
        <h2 style={{ fontSize: 18, margin: "32px 0 10px" }}>Using it from Oscar</h2>
        <p style={{ color: "var(--muted)" }}>Oscar calls this API through its <code>study_search</code> tool whenever you ask for practice questions, sample papers or exam help, and cites the question page as the source.</p>
      </main><Foot /></>
  );
}
