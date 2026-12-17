# Chalk

Free ICSE and ISC practice for Pre-KG to Class 12 (plus a university set): timed papers in the CISCE specimen pattern, worked solutions, streaks, and a tutor (Ask Chalk) that reads photos, PDFs and notes. Questions are generated or curated and link to official CISCE papers, which are never rehosted. Built for students and for AI agents (Oscar uses it through its `study_search` tool). Live at https://chalk-study.vercel.app

Live: https://oscar-study.vercel.app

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
