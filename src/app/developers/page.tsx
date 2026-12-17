import type { Metadata } from "next";
import { Nav, Foot } from "@/components/Nav";
export const metadata: Metadata = { title: "API for apps and agents" };
const B = "https://chalk-study.vercel.app";
const EP: [string, string, string][] = [
  ["GET /api/search", "q, level, subject, difficulty, board, type, limit (up to 100), offset, answers=0 to hide answers", `${B}/api/search?q=quadratic&level=10&limit=5`],
  ["GET /api/paper", "level, subject, length (full, half or sprint), seed. A whole paper in the CISCE specimen pattern with marks, answers and solutions", `${B}/api/paper?level=10&subject=Physics&length=half`],
  ["GET /api/practice", "level, subjects (comma separated), difficulty, n (up to 30), seed for a repeatable set", `${B}/api/practice?level=12&subjects=Physics&n=10`],
  ["GET /api/questions/:id", "One question with its solution, source and related questions", `${B}/api/questions/10-…`],
  ["POST /api/ask", "JSON { query, level, history, files: [{ name, image | pdf | text }] }. Streams server-sent events: bank, step, sources, token, done", `${B}/api/ask -H 'content-type: application/json' -d '{"query":"Why is the sky blue?","level":"10"}'`],
  ["GET /api/sources", "level, board. Official CISCE paper, syllabus and regulation links", `${B}/api/sources?level=10`],
  ["GET /api/meta", "Counts per class, subject and difficulty", `${B}/api/meta`],
];
export default function Dev() {
  return (
    <><Nav at="/developers" />
      <main className="wrap narrow" style={{ paddingTop: 36, paddingBottom: 56 }}>
        <h1 className="display" style={{ fontSize: "clamp(32px, 4.6vw, 46px)" }}>API for apps and agents</h1>
        <p className="lede" style={{ marginTop: 10, marginBottom: 28 }}>Free, no key, CORS open. People get 900 requests a minute per network; agents that send a <code>User-Agent</code> containing agent or bot, or an <code>x-agent</code> header, get 6,000. Every response carries <code>X-RateLimit-Remaining</code>.</p>
        <div className="stack" style={{ gap: 10 }}>{EP.map(([e, d, ex]) => (<div key={e} className="card" style={{ padding: 18 }}><h3 style={{ fontFamily: "var(--mono)", fontSize: 14, margin: 0 }}>{e}</h3><p className="muted" style={{ margin: "6px 0 12px", fontSize: 14.5 }}>{d}</p><pre style={{ margin: 0 }}>{`curl ${e.startsWith("POST") ? "" : '"'}${ex}${e.startsWith("POST") ? "" : '"'}`}</pre></div>))}</div>
        <h2 className="h3" style={{ margin: "36px 0 10px" }}>Question shape</h2>
        <pre>{`{
  "id": "10-3f2a9c1b7e", "level": "10", "subject": "Mathematics", "topic": "Quadratic equations",
  "type": "mcq", "difficulty": "medium", "marks": 3,
  "q": "Solve x² − 5x + 6 = 0.", "options": ["x = 2 or x = 3", "x = −2 or x = −3", "…"],
  "answer": "x = 2 or x = 3", "solution": "Find two numbers with product 6 and sum 5…",
  "boards": ["ICSE"],
  "source": { "kind": "generated", "name": "Chalk practice set, quadratic equations", "ref": "CISCE ICSE Mathematics syllabus, Class X" }
}`}</pre>
        <h2 className="h3" style={{ margin: "36px 0 10px" }}>Using it from Oscar</h2>
        <p className="muted">Oscar calls this API through its <code>study_search</code> tool whenever you ask for ICSE practice questions, papers or exam help, and links each question page as a source.</p>
      </main><Foot /></>
  );
}
