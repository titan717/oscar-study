# Dasu

Dasu is a gamified study app for ICSE Class 10, in the style of Duolingo. It is a fully native Flutter app (no web view) for Android, Windows, macOS and Linux. Dasu the fox guides you along one learning path per subject, made of short lessons with diagrams, streaks, hearts, XP, gems, daily quests and weekly leagues. Practice adapts to what you get wrong. Official CISCE specimen papers are built in, and Oscar, the AI tutor, answers questions inside the app.

- Website and downloads: https://oscar-study.vercel.app
- Releases: https://github.com/titan717/oscar-study/releases/latest
- App source and docs: [`dasu/`](dasu/README.md)

## Repository layout

| Path | What it is |
|--|--|
| `dasu/` | The Flutter app (Android, Windows, macOS, Linux) |
| `content/curriculum/*.dasu` | Course source for all 12 subjects: units, lessons, concept cards and questions |
| `scripts/app-content.mjs`, `scripts/diagrams.mjs` | Compile the courses and diagrams into `dasu/assets/content` |
| `src/app/page.tsx`, `src/app/landing/` | The Dasu landing page (Next.js, on Vercel) |
| `src/app/api/` | Public API, including `/api/ask` (Oscar tutor, persona `dasu`) |
| `data/questions/` | The question bank that practice draws on |
| `.github/workflows/release.yml` | Builds and publishes every platform when a `v*` tag is pushed |

## Chalk (question bank and API)

The question bank started life as Chalk, which is still available at `/chalk`.

## How the data works
- `scripts/generators.mjs`: computed questions (maths, physics, chemistry numericals, early years). The answer and the working are calculated, so they always agree.
- `scripts/curated.mjs`: hand-written concept questions aligned to NCERT chapters, and the catalogue of official sources. Official papers are linked, never rehosted.
- `data/questions/<level>.json`: the bank, one shard per level. `data/meta.json`: counts.
- `.github/workflows/grow.yml`: runs daily at 06:00 IST, adds a new seeded batch, rechecks every source link, validates the bank and commits. Vercel redeploys on push.

## API
No key, CORS open. 900 requests a minute per network for people, 6,000 for agents that send an `x-agent` header or an agent User-Agent.
`/api/search`, `/api/questions/:id`, `/api/practice`, `/api/sources`, `/api/meta`. See `/developers`.

## Develop
```
npm install
npm run data   # grow the bank locally
npm run dev
npm test
```
