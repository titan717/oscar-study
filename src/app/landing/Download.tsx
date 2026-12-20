"use client";
import { useEffect, useState } from "react";

export type Asset = { os: "android" | "windows" | "macos" | "linux"; label: string; note: string; url: string; size?: string };
const OS_NAME = { android: "Android", windows: "Windows", macos: "macOS", linux: "Linux" } as const;

function detect(): Asset["os"] | null {
  if (typeof navigator === "undefined") return null;
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return "android";
  if (/windows/i.test(ua)) return "windows";
  if (/mac os x|macintosh/i.test(ua) && !/iphone|ipad/i.test(ua)) return "macos";
  if (/linux/i.test(ua)) return "linux";
  return null;
}

export function HeroDownload({ assets, releases }: { assets: Asset[]; releases: string }) {
  const [os, setOs] = useState<Asset["os"] | null>(null);
  useEffect(() => setOs(detect()), []);
  const a = assets.find((x) => x.os === os) || assets[0];
  return (
    <div className="hero-cta">
      <a className="btn3d green big" href={a?.url || releases}>
        Get Dasu for {os ? OS_NAME[os] : "free"}
      </a>
      <a className="btn3d white big" href="#download">All platforms</a>
    </div>
  );
}

export function OsIcon({ os }: { os: Asset["os"] }) {
  const p = {
    android: <path d="M7 9h10v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2zM7.5 8a4.5 4.5 0 0 1 9 0zM9.5 6.2l-1-1.6M14.5 6.2l1-1.6M5 10v5M19 10v5" />,
    windows: <path d="M4 5.5 11 4.5v7H4zM13 4.2l7-1v8.3h-7zM4 12.5h7v7l-7-1zM13 12.5h7v8.3l-7-1z" />,
    macos: <path d="M15.5 3.5c-1 .1-2.2.8-2.8 1.7-.6.7-1 1.8-.9 2.8 1.1.1 2.2-.6 2.8-1.5.7-.8 1-1.9.9-3zM18.6 16.6c-.5 1.1-.8 1.6-1.4 2.6-.9 1.4-2.2 3-3.7 3-1.4 0-1.7-.9-3.6-.9s-2.3.9-3.6.9c-1.6 0-2.8-1.5-3.7-2.9C.1 15.6-.2 11.3 1.4 9c1.1-1.6 2.9-2.6 4.6-2.6s2.8.9 4.2.9c1.4 0 2.2-.9 4.2-.9 1.5 0 3.1.8 4.2 2.2-3.7 2-3.1 7.3 0 8z" transform="translate(2 0) scale(.85)" />,
    linux: <path d="M12 3c-2 0-3 1.6-3 4 0 1.3.3 2.1-.6 3.4C7 12.3 6 14 6 16c0 .6.1 1.1.3 1.6-.8.4-1.8.8-1.8 1.6 0 1 1.6 1.3 3 1.6 1.2.3 2 .7 2.8.7.7 0 1.2-.4 1.7-.4s1 .4 1.7.4c.8 0 1.6-.4 2.8-.7 1.4-.3 3-.6 3-1.6 0-.8-1-1.2-1.8-1.6.2-.5.3-1 .3-1.6 0-2-1-3.7-2.4-5.6-.9-1.3-.6-2.1-.6-3.4 0-2.4-1-4-3-4z" />,
  }[os];
  return <svg viewBox="0 0 24 24" width="30" height="30" fill={os === "windows" || os === "macos" ? "currentColor" : "none"} stroke={os === "windows" || os === "macos" ? "none" : "currentColor"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{p}</svg>;
}
