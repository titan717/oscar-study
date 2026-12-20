# Dasu: plan

Dasu (from *das*, ten) replaces Chalk. It is a native, gamified ICSE Class 10 prep app for Android, Windows, macOS and Linux, built with Flutter (compiled to native code, no web view), with a fox mascot also called Dasu.

## 1. Research summary (what we copy, what we fix)

| Pattern | Duolingo | Brilliant | EasyICSE / KnowledgeBoat | Dasu decision |
|---|---|---|---|---|
| Home | One winding path of round nodes, unit banners, character on the active node | Course map with level gameboard | Chapter lists | Path per subject, units = ICSE chapters, nodes snake left/right, mascot sits by the active node |
| Lesson | Full-screen takeover, progress bar, one question at a time, CHECK then feedback banner | Visual concept first, then practice | Text solutions | Teach card (diagram first) then 6-10 exercises, CHECK button, sliding green/red feedback banner with worked solution |
| Buttons | Chunky 3D press (4px bottom lip), uppercase, rounded type | Restrained | Flat | Chunky 3D press everywhere interactive, Baloo 2 rounded display |
| Motivation | Streak, XP, hearts, gems, leagues, quests, chests | Streaks, leagues | None | Streak (+freeze), XP, hearts (refill by practice, never paywalled), gems, weekly league, daily quests, chests, badges |
| Onboarding | Value before sign-up, goal, first lesson in 2 min | Placement problems | Sign-in wall | No account at all. Name, exam month, subjects, daily goal, 5-question placement, first lesson |
| Mascot | Duo reacts to every moment | Learning companion | None | Dasu reacts (idle, cheer, sad, think, wave, sleep, fire), speaks in bubbles |
| Review | Practice hub, mistakes | Practice sets | Papers | Spaced repetition per question (Leitner), "Fix mistakes", weak topics, timed mixed drills, full papers |
| Papers | n/a | n/a | Linked | Official CISCE PDFs bundled and opened in a native PDF viewer (PDFium) |
| Tutor | Max (paid) | Koji | Some | Ask Oscar, free, streaming, with the current question as context |

Trade-offs we avoid: hearts never block learning (out of hearts = a short practice refills them), no manipulative notifications, advanced students can jump ahead with a unit test ("Test out").

## 2. Information architecture

Bottom bar on phones, left rail on desktop and tablets (Duolingo web layout), plus a right rail on wide screens with streak, league and quests:

1. Learn: subject switcher (top), path of units and nodes
2. Practice: mistakes, weak topics, timed drill, flashcards (spaced repetition)
3. Papers: official CISCE specimen papers, syllabuses, Dasu mock papers
4. League: weekly leaderboard, bronze to diamond
5. Profile: stats, badges, streak calendar, settings
Floating: Ask Oscar chat (also inside every feedback banner: "Explain with Oscar")

## 3. Data

- `scripts/app-content.mjs` builds `dasu/assets/content/` from:
  - `content/curriculum/*.json`: subjects, units (ICSE 2027 syllabus chapters), concept cards with diagrams, authored questions
  - `data/questions/10.json`: the existing generated and curated bank, mapped to units by topic
  - `content/papers.json`: the official PDFs bundled under `dasu/assets/papers/`
- Content updates over the air: the app checks `content/manifest.json` on GitHub and downloads a newer content pack without an app update.

## 4. Personalisation

- Per-question memory (Leitner box 0-5, due date), per-topic mastery (0-1, exponential moving average)
- Lesson builder mixes new items with due reviews (~30%) and weak-topic items
- Difficulty adapts: two correct in a row raises difficulty, a miss lowers it
- "For you" card on Learn picks the weakest subject with the nearest exam

## 5. Updates and releases

- GitHub Releases on titan717/oscar-study (made public): APK (signed), Windows installer (Inno Setup), macOS DMG, Linux AppImage and tar.gz
- In-app updater checks the latest release, downloads the right asset and starts the installer (Android package installer, Windows setup, DMG, AppImage self-replace)

## 6. Milestones

1. Plan, scaffold, design tokens, fonts, CI
2. Mascot and icon set (SVG), core widgets (3D button, progress, path node, feedback banner)
3. Content pipeline and curriculum for all subjects
4. Screens: onboarding, Learn, lesson, complete, practice, papers, league, profile, Ask Oscar
5. Personalisation, streak and league logic, sounds, haptics
6. Auto-update and content updates
7. Landing page (Next.js, the existing Vercel project)
8. Release v1.0.0 for 4 platforms
9. Compare against Duolingo and Brilliant screenshots, criticise, refine, release again
