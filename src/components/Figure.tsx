"use client";
import { useEffect, useRef, useState } from "react";
import { FIGURE_HTML, FIGURE_CSS } from "./generated/figure";

/** Chalk at the board: the isometric mascot figure. The drawing is static SVG; motion loads from an external module. */
export function Figure() {
  const ref = useRef<HTMLDivElement>(null); const [theme, setTheme] = useState<"dark" | "light">("dark");
  useEffect(() => { const m = matchMedia("(prefers-color-scheme: light)"); const f = () => setTheme(m.matches ? "light" : "dark"); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  useEffect(() => {
    const s = document.createElement("script"); s.type = "module"; s.src = `/figure/chalk-board.js?m=${Date.now()}`;
    document.body.appendChild(s); return () => { s.remove(); };
  }, []);
  return (
    <div ref={ref} className="iso hero-figure" data-theme={theme}>
      <style dangerouslySetInnerHTML={{ __html: FIGURE_CSS }} />
      <div dangerouslySetInnerHTML={{ __html: FIGURE_HTML }} />
    </div>
  );
}
