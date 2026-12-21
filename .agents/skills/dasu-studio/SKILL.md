---
name: dasu-studio
description: Read first for any work on Study Dasu (this repo, titan717/oscar-study). Covers the Flutter app UI and mascot, lessons and board questions, the AI tutor, the timetable, the narrated lesson films, and shipping a release.
---

# Dasu studio

Study Dasu is a gamified ICSE Class 10 study app (Flutter, in `dasu/`) with a Next.js site and API at the repo root. The owner builds it in long agent sessions; this skill is the hand-off between them.

## Start of every session

1. Read [`references/status.md`](references/status.md): the release in flight, its branch, what is done, and the next step. Check out that branch before you edit anything (`git fetch && git checkout <branch>`).
2. Read the reference for the branch of work you are on:
   - App screens, mascot, brand, icons, theme: [`references/app.md`](references/app.md)
   - Lessons, concept cards, board questions, syllabus: [`references/content.md`](references/content.md)
   - Lesson films (narrated explainer videos): [`references/films.md`](references/films.md)
   - Changelog, tests, commits, tagging: [`references/release.md`](references/release.md)
3. Work, then finish the session by rewriting `references/status.md` so the next agent can start cold: what changed, what is verified, what is next, and any open question for the owner. Commit it with the work.

## House rules

- **Guardrails.** A `v*` tag triggers `.github/workflows/release.yml`, which builds every platform and auto-updates students' installed apps. Ask the owner before you push app code to `main`, before you push a tag, and before you upload a public video or asset (GitHub release assets, Vercel). Feature branches and docs-only commits to `main` are fine.
- **Critic loop.** Every user-facing change goes through an independent critic subagent. It reviews screenshots and renders against the brief, criticises, and never edits files. Fix what it raises and send it the next round until it approves. Record the round and verdict in `status.md`.
- **Handcrafted.** The owner wants mascot art, diagrams and film scenes drawn in code (SVG, GSAP), not generated images or stock. Narration is the one synthetic element.
- **Brand.** Light theme is the default. The accent is the 1.2.0 green `#58CC02` (text-safe `#377D00`). The mascot is Dasu, a fluffy blue monster (original design, inspired by the owner's reference, never traced). The logo is the wordmark plus character (`dasu/assets/brand/wordmark*.svg`). The app is "Dasu"; the tutor backend is still Oscar AI.
- **Board-first.** Everything is measured against the ICSE syllabus and the CISCE specimen and model papers: board difficulty, board wording, marks-to-length.
- **Commits** end with the trailer `Co-authored-by: Perplexity <noreply@perplexity.ai>`.
