"use client";
import { useEffect } from "react";
/** Shows the header's bottom rule once the page has scrolled. */
export function NavShade() {
  useEffect(() => { const n = document.getElementById("nav"); const f = () => n?.setAttribute("data-scrolled", String(scrollY > 8)); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  return null;
}
