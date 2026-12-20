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
  const bank = search({ q: (fileText && generic ? fileText.slice(0, 400) : query) || "", level }, 4).items.filter(() => !!(query || fileText));
  const who = level ? `${boardOf(level)} ${levelLabel(level)}` : "ICSE or ISC";
  const instructions = [
    dasu ? "You are Oscar, the friendly tutor inside Dasu, a gamified study app for ICSE Class 10 students preparing for the CISCE board exam. Follow the current ICSE Class 10 syllabus and marking scheme. Explain simply, show working in numbered steps, give units, and end with the final answer in bold. Write maths in plain text (x^2, sqrt(3), 3/4) instead of LaTeX. Be encouraging but brief." : `You are Chalk, a calm study tutor for ${who} students in India. Follow the CISCE syllabus and the way ICSE and ISC papers are marked: show the method in numbered steps, give units, and end with the final answer in bold.`,
    "If the student attached a photo or file, read it first and say which question you are answering. Only search the web when the question needs facts you are unsure of; never search for the file name or for generic phrases. Keep it short and exam-ready. Use plain sentences; no emoji.",
    dasu && profile ? `About this student (from their progress in Dasu; use it to personalise: refer to their weak topics, days left and goals when relevant, but do not recite it):\n${profile}` : "",
    dasu && memory ? `Things the student told you earlier (remember them and adapt):\n- ${memory}` : "",
    dasu && context ? `What the student is doing in Dasu right now:\n${context}` : "",
    bank.length ? `Related questions from the Chalk bank (use them for style, never invent marks):\n${bank.map((q, i) => `${i + 1}. [${q.subject}, ${q.topic}] ${q.q} Answer: ${q.answer}`).join("\n")}` : "",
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
