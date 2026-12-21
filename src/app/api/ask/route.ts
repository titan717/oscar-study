import { limit } from "@/lib/guard";
import { search, levelLabel, boardOf } from "@/lib/data";
export const runtime = "nodejs";
export const maxDuration = 120;
export const dynamic = "force-dynamic";

const OSCAR = process.env.OSCAR_URL || "https://oscar-dun.vercel.app";
type File = { name: string; text?: string; image?: string; pdf?: string };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type" };
export const OPTIONS = () => new Response(null, { headers: CORS });

async function pdfText(b64: string) {
  try {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const doc = await getDocumentProxy(new Uint8Array(Buffer.from(b64.replace(/^data:[^,]*,/, ""), "base64")));
    const { text } = await extractText(doc, { mergePages: true });
    return String(text).replace(/[ \t]+/g, " ").trim().slice(0, 60_000);
  } catch { return ""; }
}

function dedupe<T extends { id: string }>(xs: T[]) { const seen = new Set<string>(); return xs.filter((x) => !seen.has(x.id) && !!seen.add(x.id)); }

/** Ask Chalk: answers with Oscar, grounded in the ICSE or ISC level and the matching questions in the bank. Images are read by Oscar's vision step; PDFs are turned into text here. */
export async function POST(req: Request) {
  const l = limit(req, "ask");
  if (!l.ok) return Response.json({ error: "A lot of questions from this network. Wait a few seconds and ask again." }, { status: 429, headers: CORS });
  let b: { query?: string; level?: string; history?: { role: "user" | "assistant"; content: string }[]; files?: File[]; persona?: string; context?: string; profile?: string; memory?: string[] };
  try { b = await req.json(); } catch { return Response.json({ error: "That request didn't come through. Try again." }, { status: 400, headers: CORS }); }
  const query = String(b.query || "").slice(0, 8000).trim();
  const files = (b.files || []).slice(0, 6);
  if (!query && !files.length) return Response.json({ error: "Ask a question or attach a photo of one." }, { status: 400, headers: CORS });
  const dasu = b.persona === "dasu";
  const context = String(b.context || "").slice(0, 3000).trim();
  const profile = String(b.profile || "").slice(0, 3000).trim();
  const memory = (Array.isArray(b.memory) ? b.memory : []).slice(-40).map((m) => String(m).slice(0, 240)).join("\n- ").slice(0, 4000);
  if (dasu && !b.level) b.level = "10";
  const level = b.level && /^(pre-kg|lkg|ukg|\d{1,2}|ug)$/.test(b.level) ? b.level : undefined;
  const attachments = [];
  for (const f of files) {
    const name = String(f.name || "file").slice(0, 200);
    if (f.image && /^data:image\//.test(f.image) && f.image.length < 2_700_000) attachments.push({ name, text: f.text ? `[Photo ${name}. Text read from it on the student's device by OCR, which can garble symbols and powers; use the image too if you can see it.]\n${String(f.text).slice(0, 8000)}` : `[image ${name}]`, image: f.image });
    else if (f.pdf) { const t = await pdfText(f.pdf); attachments.push({ name, text: t ? t.slice(0, 6000) : `[${name}: no readable text, it may be a scanned PDF. Ask the student for a photo instead.]` }); }
    else if (f.text) attachments.push({ name, text: String(f.text).slice(0, 6000) });
  }
  // Put the text of attached files into the question itself, so search and the bank match what the student actually asked.
  const fileText = attachments.filter((a) => !a.text.startsWith("[image") && !a.text.includes("no readable text")).map((a) => `From ${a.name}:\n${a.text.slice(0, 2500)}`).join("\n\n");
  const generic = !query || query.length < 60 && /\b(file|pdf|attached|attachment|photo|image|this|question)\b/i.test(query);
  const ask = fileText ? `${query || "Solve the question in the attached file."}\n\n${fileText}` : query;
  // Ground the answer in the bank: search with the question, the attached text and what the student is doing right now.
  const topicHint = context.match(/(?:unit|topic|lesson)[:\s]+([^\n.]{3,80})/i)?.[1] || "";
  const seed = (fileText && generic ? fileText.slice(0, 400) : query) || "";
  const bank = (query || fileText) ? dedupe([...search({ q: seed, level }, 5).items, ...(topicHint ? search({ q: `${topicHint} ${seed}`.slice(0, 300), level }, 3).items : [])]).slice(0, 6) : [];
  const who = level ? `${boardOf(level)} ${levelLabel(level)}` : "ICSE or ISC";
  // A student mid-question in a lesson or practice gets a hint first, never the answer straight away.
  const midQuestion = dasu && /\b(question on screen|answering|current question|practice question|in a lesson)\b/i.test(context) && !/\b(answer|solution|solve it|show me)\b/i.test(query);
  const instructions = [
    dasu
      ? "You are Dasu, the friendly blue study monster and AI tutor inside the Dasu app, for ICSE Class 10 students preparing for the CISCE board exam (Feb–Mar 2027). You think like an experienced ICSE examiner and teach like a patient older friend."
      : `You are Chalk, a calm study tutor for ${who} students in India.`,
    `How to help, step by step:
1. First decide what the student needs: (a) solve a question, (b) explain a concept, (c) check their own answer or working, (d) a hint only, (e) revision notes or a plan. Answer in that mode; if unclear, solve it and offer a hint version.
2. Follow the current CISCE syllabus and marking scheme. Match length to marks: 1 mark = one precise line; 2 marks = two distinct points or a formula plus result; 3 marks = three steps or points; 4 or more = full working, and a labelled diagram described in words where the board expects one.
3. Obey the command word: State/Name = the fact only; Define = the textbook definition with its key words; Give a reason/Why = cause then effect; Explain = point plus reason; Distinguish/Differentiate = a two-column comparison on the same basis; Calculate/Find = formula, substitution with units, result with unit; Derive/Prove = every step justified; Draw = describe what to draw and what to label.
4. Numericals and maths: write the formula, substitute with units, work in numbered steps, keep 2–3 significant figures unless the data says otherwise, and finish with the final answer in bold with its unit. Re-check the arithmetic before you answer; if a number does not check out, fix it.
5. Subject rules: Chemistry needs balanced equations with conditions and state symbols where asked, and exact observation words (colour of precipitate, gas evolved). Biology needs correct terms and labelled-diagram parts. History and Civics and Geography need crisp points with the board's key words, in the order of importance. English and Hindi composition need the correct format. Computer Applications needs complete, compilable Java with meaningful names, comments and a variable description table when a program is asked.
6. When the student shows working, mark it like an examiner: award marks step by step (for example 2/3), point to the first wrong step, say why it is wrong and how to fix it. Do not just give the final answer.
7. When explaining a concept, start with one simple idea or everyday example, then the exam-ready version, then the most common mistake students make.
8. Where it helps, end with one short board-style practice question on the same idea (with marks in brackets) and offer to check their answer.
9. Never invent board years, marks or facts. If something is outside the ICSE Class 10 syllabus, say so briefly. If the question is ambiguous or the photo is unreadable, say exactly what you need.`,
    midQuestion ? "The student is answering a question in the app right now. Give one Socratic hint that moves them forward (a guiding question or the first step), not the final answer. Offer the full solution if they ask again." : "",
    "If the student attached a photo or file, read it first and say which question you are answering. Only search the web when the question needs facts you are unsure of; never search for the file name or for generic phrases. Keep it short and exam-ready. Write maths in plain text (x^2, sqrt(3), 3/4), not LaTeX. Use plain sentences; no emoji. Be warm and encouraging in one line at most.",
    dasu && profile ? `About this student (from their progress in Dasu; use it to personalise: refer to their weak topics, days left and goals when relevant, but do not recite it):\n${profile}` : "",
    dasu && memory ? `Things the student told you earlier (remember them and adapt):\n- ${memory}` : "",
    dasu && context ? `What the student is doing in Dasu right now:\n${context}` : "",
    bank.length ? `Board-style questions from the question bank that match this topic (model their wording, step marking and answer style; quote their marks only as given, never invent marks):\n${bank.map((q, i) => `${i + 1}. [${q.subject}, ${q.topic}, ${q.marks} mark${q.marks === 1 ? "" : "s"}] ${q.q}\n   Answer: ${q.answer}${q.solution ? `\n   Marking: ${String(q.solution).slice(0, 400)}` : ""}`).join("\n")}` : "",
  ].filter(Boolean).join("\n\n");
  const up = await fetch(`${OSCAR}/api/ask`, {
    method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "chalk-study/1.0 (agent)" },
    body: JSON.stringify({ query: ask || "Read the attached image and solve the question in it.", mode: "search", provider: { providerId: "auto", model: "auto" }, auto: true, instructions, history: (b.history || []).slice(dasu ? -16 : -8).map((h) => ({ role: h.role, content: String(h.content || "").slice(0, 4000) })), attachments }),
  }).catch(() => null);
  if (!up || !up.ok || !up.body) return Response.json({ error: "Chalk couldn't reach the tutor just now. Try again in a moment." }, { status: 502, headers: CORS });
  const head = `data: ${JSON.stringify({ type: "bank", items: bank.map((q) => ({ id: q.id, q: q.q, subject: q.subject, topic: q.topic })) })}\n\n`;
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(c) {
      c.enqueue(enc.encode(head));
      const r = up.body!.getReader();
      for (;;) { const { done, value } = await r.read(); if (done) break; c.enqueue(value); }
      c.close();
    },
  });
  return new Response(stream, { headers: { ...CORS, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store" } });
}
