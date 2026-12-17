/* Small, safe Markdown renderer for tutor answers: paragraphs, lists, headings, code, bold, italics and [n] citations. */
import type { ReactNode } from "react";
import katex from "katex";
const tex = (src: string, display: boolean, key: string) => {
  try { return <span key={key} className={display ? "math-d" : "math-i"} dangerouslySetInnerHTML={{ __html: katex.renderToString(src, { displayMode: display, throwOnError: false, output: "html", strict: "ignore" }) }} />; }
  catch { return <code key={key}>{src}</code>; }
};
type Src = { n: number; url: string; title?: string };
function inline(t: string, src: Src[], key: string): ReactNode[] {
  const out: ReactNode[] = []; const re = /(\\\((.+?)\\\)|\$([^$\n]+?)\$|\*\*[^*]+\*\*|`[^`]+`|\[(\d{1,2})\](?!\()|\[([^\]]+)\]\((https?:[^)\s]+)\))/g;
  let last = 0, m: RegExpExecArray | null, i = 0;
  while ((m = re.exec(t))) {
    if (m.index > last) out.push(t.slice(last, m.index));
    const s = m[0];
    if (m[2] !== undefined || m[3] !== undefined) out.push(tex(m[2] ?? m[3], false, key + i));
    else if (s.startsWith("**")) out.push(<strong key={key + i}>{s.slice(2, -2)}</strong>);
    else if (s.startsWith("`")) out.push(<code key={key + i}>{s.slice(1, -1)}</code>);
    else if (m[4]) { const x = src.find((y) => y.n === +m![4]); out.push(x ? <sup key={key + i}><a href={x.url} target="_blank" rel="noopener" title={x.title}>{m[4]}</a></sup> : s); }
    else if (m[5]) out.push(<a key={key + i} href={m[6]} target="_blank" rel="noopener" style={{ color: "var(--accent)" }}>{m[5]}</a>);
    last = m.index + s.length; i++;
  }
  if (last < t.length) out.push(t.slice(last));
  return out;
}
export function Md({ text, sources = [] }: { text: string; sources?: Src[] }) {
  const blocks: ReactNode[] = []; const lines = text.replace(/\r/g, "").split("\n"); let i = 0, k = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^\s*(\\\[|\$\$)/.test(l)) {
      const close = /\\\[/.test(l) ? /\\\]\s*$/ : /\$\$\s*$/; const buf: string[] = [l.replace(/^\s*(\\\[|\$\$)/, "")];
      while (!close.test(buf[buf.length - 1]) && i + 1 < lines.length) buf.push(lines[++i]);
      i++; blocks.push(tex(buf.join("\n").replace(/(\\\]|\$\$)\s*$/, ""), true, `m${k++}`)); continue;
    }
    if (/^```/.test(l)) { const buf: string[] = []; i++; while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]); i++; blocks.push(<pre key={k++}><code>{buf.join("\n")}</code></pre>); continue; }
    if (/^#{1,4}\s/.test(l)) { blocks.push(<h4 key={k++}>{inline(l.replace(/^#+\s/, ""), sources, `h${k}`)}</h4>); i++; continue; }
    if (/^\s*([-*]|\d+[.)])\s+/.test(l)) {
      const ordered = /^\s*\d/.test(l); const items: string[] = []; const start = ordered ? parseInt(l, 10) || 1 : 1;
      while (i < lines.length && /^\s*([-*]|\d+[.)])\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*]|\d+[.)])\s+/, ""));
      blocks.push(ordered ? <ol key={k++} start={start}>{items.map((x, j) => <li key={j}>{inline(x, sources, `l${k}${j}`)}</li>)}</ol> : <ul key={k++}>{items.map((x, j) => <li key={j}>{inline(x, sources, `l${k}${j}`)}</li>)}</ul>); continue;
    }
    if (!l.trim()) { i++; continue; }
    const buf: string[] = []; while (i < lines.length && lines[i].trim() && !/^(```|#{1,4}\s|\s*([-*]|\d+[.)])\s+)/.test(lines[i])) buf.push(lines[i++]);
    blocks.push(<p key={k++}>{buf.flatMap((b, j) => [...(j ? [<br key={`b${j}`} />] : []), ...inline(b, sources, `p${k}_${j}`)])}</p>);
  }
  return <>{blocks}</>;
}
