"use client";
/* Turns picked or pasted files into what /api/ask accepts: images shrunk to a JPEG data URL, PDFs as base64, text as text. */
export type Picked = { name: string; kind: "image" | "pdf" | "text"; image?: string; pdf?: string; text?: string; size: number };
const TEXT = /\.(txt|md|csv|json|java|py|js|ts|c|cpp|html|xml|tex)$/i;
export const ACCEPT = "image/*,.pdf,.txt,.md,.csv,.json,.java,.py,.js,.ts,.c,.cpp,.html,.tex";
function shrink(file: File, max = 1600): Promise<string> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", 0.85)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("That image couldn't be opened.")); };
    img.src = url;
  });
}
const b64 = (file: File) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] || ""); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
export async function pick(file: File): Promise<Picked> {
  if (file.type.startsWith("image/")) return { name: file.name || "photo.jpg", kind: "image", image: await shrink(file), size: file.size };
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) { if (file.size > 6_000_000) throw new Error("PDFs up to 6 MB work best. Try a smaller one or a photo of the page."); return { name: file.name, kind: "pdf", pdf: await b64(file), size: file.size }; }
  if (file.type.startsWith("text/") || TEXT.test(file.name)) return { name: file.name, kind: "text", text: (await file.text()).slice(0, 60_000), size: file.size };
  throw new Error(`${file.name} isn't a type Chalk can read yet. Photos, PDFs and text files work.`);
}
export const toWire = (f: Picked) => ({ name: f.name, image: f.image, pdf: f.pdf, text: f.text });

/**
 * Reads the writing in a photo on the device (Tesseract, English), so the tutor gets the question even when no
 * vision model is free to look at the image. Returns "" if nothing legible was found or it took too long.
 */
export async function ocr(image: string, timeout = 25_000): Promise<string> {
  try {
    const { createWorker } = await import("tesseract.js");
    const w = await createWorker("eng");
    const job = w.recognize(image).then((r) => r.data.text).finally(() => w.terminate());
    const t = await Promise.race([job, new Promise<string>((res) => setTimeout(() => res(""), timeout))]);
    const clean = t.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    return clean.replace(/[^A-Za-z0-9]/g, "").length >= 12 ? clean.slice(0, 8000) : "";
  } catch { return ""; }
}
