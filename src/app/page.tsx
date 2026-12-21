import type { Metadata } from "next";
import { Baloo_2, Nunito } from "next/font/google";
import catalog from "../../dasu/assets/content/catalog.json";
import { TryLesson } from "./landing/TryLesson";
import { HeroDownload, OsIcon, type Asset } from "./landing/Download";
import "./landing/landing.css";

const display = Baloo_2({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--d-display", display: "swap" });
const body = Nunito({ subsets: ["latin"], weight: ["600", "700", "800", "900"], variable: "--d-body", display: "swap" });

export const metadata: Metadata = {
  title: { absolute: "Dasu · ICSE Class 10, one tiny lesson at a time" },
  description: "Dasu is a free, gamified study app for ICSE Class 10. Bite-size lessons for every subject, streaks, leagues, official CISCE specimen papers and Oscar, an AI tutor. Native apps for Android, Windows, macOS and Linux.",
  icons: { icon: "/dasu/icon.svg" },
  openGraph: { title: "Dasu", description: "ICSE Class 10, one tiny lesson at a time.", siteName: "Dasu", type: "website" },
};
export const revalidate = 600;

const REPO = "titan717/oscar-study";
const RELEASES = `https://github.com/${REPO}/releases/latest`;

type GhAsset = { name: string; browser_download_url: string; size: number };
async function release(): Promise<{ version: string | null; assets: Asset[] }> {
  const want: [Asset["os"], RegExp, string, string][] = [
    ["android", /android-arm64\.apk$/, "Android", "APK · Android 7 and up"],
    ["windows", /windows-setup\.exe$/, "Windows", "Installer · Windows 10 and 11"],
    ["macos", /macos\.dmg$/, "macOS", "DMG · Apple silicon and Intel"],
    ["linux", /\.AppImage$/, "Linux", "AppImage · x86_64"],
  ];
  let list: GhAsset[] = []; let version: string | null = null;
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: "application/vnd.github+json" }, next: { revalidate: 600 } });
    if (r.ok) { const j = await r.json(); list = j.assets || []; version = j.tag_name || null; }
  } catch {}
  return {
    version,
    assets: want.map(([os, re, label, note]) => {
      // Android: prefer the small 64-bit APK, fall back to the universal one.
      const a = list.find((x) => re.test(x.name)) || (os === "android" ? list.find((x) => /android\.apk$/.test(x.name)) : undefined);
      return { os, label, note, url: a?.browser_download_url || RELEASES, size: a ? `${Math.round(a.size / 1048576)} MB` : undefined };
    }),
  };
}

type Subj = { id: string; name: string; short: string; icon: string; color: string; optional: boolean; blurb: string; units: unknown[]; stats?: { lessons?: number; authored?: number; bank?: number } };

const FEATURES = [
  { icon: "streak", title: "Streaks", text: "Learn a little every day and watch your flame grow. A streak freeze saves you on busy days." },
  { icon: "heart", title: "Hearts", text: "Five hearts per lesson keep you careful. Run out? Practise old mistakes to earn them back." },
  { icon: "league-gold", title: "Leagues", text: "Compete with 30 learners each week. Top 7 move up, from Bronze all the way to Diamond." },
  { icon: "chest", title: "Quests and chests", text: "Daily quests reward you with gems. Open treasure chests on the path for surprise bonuses." },
  { icon: "crown", title: "Mastery", text: "Every unit has levels. Spaced repetition brings back what you are about to forget." },
  { icon: "target", title: "Made for you", text: "Pick your subjects, exam date and level. Dasu plans what to learn next and adapts to your mistakes." },
];

const FAQ = [
  ["Is Dasu free?", "Yes. Every lesson, paper and practice session is free, with no ads and no account needed to start."],
  ["Which syllabus does it follow?", "The current CISCE ICSE Class 10 syllabus for the 2027 board exams. Lessons are mapped to official units, and practice is in the style of specimen papers."],
  ["Does it work offline?", "Lessons, practice and the bundled CISCE papers all work offline. Only Ask Oscar and leagues need the internet."],
  ["Who is Oscar?", "Oscar is the AI tutor built into Dasu. Ask in words, snap a photo of a question or attach a PDF. Oscar answers step by step, the way ICSE examiners expect."],
  ["Is it really a native app?", "Yes. Dasu is built with Flutter and compiled to native code on every platform. No web view, so it is fast and smooth even on budget phones."],
  ["How do updates work?", "Dasu checks GitHub Releases for new versions and offers a one-tap update, so you always have the latest lessons."],
];

export default async function Landing() {
  const { assets, version } = await release();
  const subjects = (catalog.subjects as unknown as Subj[]);
  const t = catalog.totals as { lessons: number; authored: number; bank: number };
  const questions = t.authored + t.bank;
  const n = (x: number) => x.toLocaleString("en-IN");
  return (
    <div className={`dasu ${display.variable} ${body.variable}`}>
      <header className="d-nav">
        <div className="d-wrap d-nav-in">
          <a className="d-logo" href="#top" aria-label="Dasu home"><img src="/dasu/icon.svg" alt="" width={40} height={40} /><img className="d-word" src="/wordmark-compact.svg" alt="dasu" width={94} height={36} /></a>
          <nav aria-label="Sections"><a href="#how">How it works</a><a href="#oscar">Oscar AI</a><a href="#subjects">Subjects</a><a href="#faq">FAQ</a></nav>
          <a className="btn3d green small" href="#download">Download</a>
        </div>
      </header>

      <main id="top">
        <section className="d-hero">
          <div className="d-wrap d-hero-in">
            <div className="d-hero-copy">
              <p className="kicker">ICSE Class 10 · Boards 2027</p>
              <h1>The fun, free way to <em>ace your boards.</em></h1>
              <p className="lede">Bite-size lessons for every ICSE subject, with streaks, leagues and a fluffy blue monster called Dasu cheering you on. Stuck? Ask Dasu, your AI tutor, and get it explained step by step.</p>
              <HeroDownload assets={assets} releases={RELEASES} />
              <ul className="d-trust">
                <li><b>{n(questions)}+</b> questions</li>
                <li><b>12</b> subjects</li>
                <li><b>{t.lessons}</b> lessons</li>
                <li>Official CISCE papers inside</li>
              </ul>
            </div>
            <div className="d-hero-art">
              <img className="hero-fox" src="/mascot/wave.svg" alt="Dasu the monster waving" width={180} height={180} />
              <TryLesson />
              <p className="try-hint">Try it. This is a real Dasu question.</p>
            </div>
          </div>
        </section>

        <div className="d-marquee" aria-hidden>
          <div className="d-marquee-in">
            {[...subjects, ...subjects].map((s, k) => (
              <span key={k}><img src={`/icons/${s.icon}.svg`} alt="" width={28} height={28} />{s.short}</span>
            ))}
          </div>
        </div>

        <section id="how" className="d-sec">
          <div className="d-wrap">
            <h2>Learn in five minutes a day. <em>Really.</em></h2>
            <p className="sub">Dasu works like your favourite language app, built only for the ICSE Class 10 exam.</p>
            <div className="steps">
              {[
                { img: "p_learn", n: "1", t: "Follow your path", d: "Every subject is one clear path of units, from Force to Organic chemistry. Tap the next circle and go." },
                { img: "p_l1", n: "2", t: "See it, then try it", d: "Each idea starts with a clean diagram and a short card. Then one question at a time, never a wall of text." },
                { img: "p_ok", n: "3", t: "Get instant feedback", d: "Right answers earn XP and a happy Dasu. Wrong ones show the method, and come back later until they stick." },
              ].map((s) => (
                <article className="step" key={s.n}>
                  <div className="phone"><img src={`/dasu/shots/${s.img}.webp`} alt={s.t} width={412} height={880} loading="lazy" /></div>
                  <div className="step-t"><span className="stepnum">{s.n}</span><div><h3>{s.t}</h3><p>{s.d}</p></div></div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="d-sec d-yellow">
          <div className="d-wrap">
            <div className="split">
              <div>
                <h2>Studying that feels like a <em>game.</em></h2>
                <p className="sub left">The habits that keep millions coming back to learning apps, tuned for board exam prep.</p>
                <div className="feats">
                  {FEATURES.map((f) => (
                    <div className="feat" key={f.title}><img src={`/icons/${f.icon}.svg`} alt="" width={48} height={48} /><div><h3>{f.title}</h3><p>{f.text}</p></div></div>
                  ))}
                </div>
              </div>
              <div className="phone tilt"><img src="/dasu/shots/p_league.webp" alt="Bronze League leaderboard in Dasu" width={412} height={880} loading="lazy" /></div>
            </div>
          </div>
        </section>

        <section id="oscar" className="d-sec d-dark">
          <div className="d-wrap split rev">
            <div className="phone tilt-l"><img src="/dasu/shots/p_ask.webp" alt="Ask Oscar screen in Dasu" width={412} height={880} loading="lazy" /></div>
            <div>
              <p className="kicker light">Powered by Oscar</p>
              <h2>An AI tutor that knows <em>your syllabus.</em></h2>
              <p className="sub left light">Type a doubt, snap a photo of a sum or attach a PDF. Oscar answers in numbered steps with units and the final answer in bold, following the ICSE marking scheme.</p>
              <ul className="ticks">
                <li>Tap <b>Why?</b> after any question for a deeper explanation</li>
                <li>Reads photos of handwritten and printed questions</li>
                <li>Knows which unit you are on and what you got wrong</li>
                <li>Shows its sources so you can check</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="d-sec">
          <div className="d-wrap split">
            <div>
              <p className="kicker">Inside the app</p>
              <h2>Official CISCE papers, <em>right inside.</em></h2>
              <p className="sub left">The 2027 specimen question papers with marking schemes are bundled in the app. Open one, start the exam timer, and ask Oscar about any question. No downloads, no hunting through websites.</p>
              <ul className="ticks dark">
                <li>Specimen papers for every core subject</li>
                <li>Exam mode with a real three-hour timer</li>
                <li>Works fully offline</li>
              </ul>
            </div>
            <div className="phone tilt"><img src="/dasu/shots/p_papers.webp" alt="Official papers list in Dasu" width={412} height={880} loading="lazy" /></div>
          </div>
        </section>

        <section id="subjects" className="d-sec d-sky">
          <div className="d-wrap">
            <h2>Every ICSE Class 10 subject. <em>One app.</em></h2>
            <p className="sub">Core subjects plus the common electives. Pick yours when you start.</p>
            <div className="subjects">
              {subjects.map((s) => (
                <div className="subj" key={s.id} style={{ ["--c" as string]: s.color }}>
                  <img src={`/icons/${s.icon}.svg`} alt="" width={56} height={56} />
                  <div><h3>{s.name}</h3><p>{s.blurb}</p><small>{s.units.length} units{s.stats?.authored || s.stats?.bank ? ` · ${n((s.stats?.authored || 0) + (s.stats?.bank || 0))} questions` : ""}{s.optional ? " · elective" : ""}</small></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="download" className="d-sec">
          <div className="d-wrap">
            <h2>Get Dasu. <em>It is free.</em></h2>
            <p className="sub">Native apps for phone and computer. Your progress stays on your device.{version ? ` Latest version ${version.replace(/^v/, "")}.` : ""}</p>
            <div className="dl">
              {assets.map((a) => (
                <a className="dl-card" href={a.url} key={a.os}>
                  <OsIcon os={a.os} />
                  <b>{a.label}</b>
                  <span>{a.note}{a.size ? ` · ${a.size}` : ""}</span>
                </a>
              ))}
            </div>
            <p className="dl-note">On macOS, right-click the app and choose Open the first time. On Android, allow installs from your browser when asked. <a href={RELEASES}>All files and release notes</a></p>
          </div>
        </section>

        <section id="faq" className="d-sec d-soft">
          <div className="d-wrap narrow">
            <h2>Questions, <em>answered.</em></h2>
            <div className="faq">
              {FAQ.map(([q, a]) => (
                <details key={q}><summary>{q}</summary><p>{a}</p></details>
              ))}
            </div>
          </div>
        </section>

        <section className="d-close">
          <div className="d-wrap">
            <img src="/mascot/trophy.svg" alt="Dasu holding a trophy" width={200} height={200} />
            <h2>Your boards start in February. <em>Start today.</em></h2>
            <a className="btn3d green big" href="#download">Download Dasu</a>
          </div>
        </section>
      </main>

      <footer className="d-foot">
        <div className="d-wrap d-foot-in">
          <div className="d-logo light"><img className="d-word" src="/wordmark.svg" alt="dasu" width={150} height={76} /></div>
          <p>Made for ICSE Class 10 students. Not affiliated with CISCE. Specimen papers © CISCE, included for study.</p>
          <nav aria-label="Footer"><a href={`https://github.com/${REPO}`}>GitHub</a><a href={RELEASES}>Releases</a><a href="/chalk">Chalk practice site</a></nav>
        </div>
      </footer>
    </div>
  );
}
