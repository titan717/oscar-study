# Status: release 1.5.0 in flight

Rewrite this file at the end of every session. Dated 2026-12-21.

## The brief (owner, verbatim intent)

Release 1.5 of Study Dasu:

- a mascot redesign, properly rigged
- a distinctive logo: wordmark plus character
- the 1.2.0 green accent back
- light theme by default
- a smarter AI tutor
- an optimised timetable
- more curated lessons that simplify concepts and match board difficulty, with board questions inside lessons and in practice, all checked against the syllabus and model papers
- a "watch video" option for every lesson, as a TED-Ed and Fern-style narrated explainer with sound effects and a calm, deep, experienced narrator
- a critic subagent reviewing until the UI and UX show real design taste

Owner's answers:

- Video scope: pilot 3–5 polished films in one subject for review, then roll out in batches.
- Logo: wordmark plus character.
- Video delivery: streamed online and cached after the first watch.

## Branch

`release-1.5`, version `1.5.0+6` in `dasu/pubspec.yaml`. It is pushed to GitHub as work in progress and has not been merged to `main` or tagged.

## Done and verified

- Mascot v2:
  - generator `scripts/mascot.mjs`, spring rig `dasu/lib/ui/widgets/mascot.dart`
  - brand SVGs, icons regenerated with `scripts/brand-icons.sh`
  - the fixed horn-path bug had made flutter_svg reject every pose
- Theme:
  - green accent restored, light default, `DasuColors.deep()` for contrast
  - the Commerce colour is #FF9600
- Planner rewrite (`planFor`, spaced reviews, study leave) and a fix for the `maths` vs `mathematics` exam-date key. `planner_test` passes.
- Plan screen: a task list with done checks (`Progress.planDone`), and a compact timetable of 2 full days plus summary lines for later days.
- Lesson screen: the question is the headline, round option badges, keyboard numbers on desktop only.
- Tutor prompt in `src/app/api/ask/route.ts`:
  - an examiner-mindset 9-step playbook
  - a Socratic hint when a student is mid-question
  - bank search with a topic hint
- Screenshot harness `dasu/test/shots_test.dart` and the SVG parse test `svg_assets_test.dart`.
- Critic Round 4 approved the core UI. Its minor items are fixed; item 8 (olive deep green) was accepted as is.
- Pilot film 1, "Turning effect of a force" (physics.force.1):
  - script, narration (voice charon), scenes, SFX, score and premix are done
  - source is in `films/turning-effect/`
  - premix measures −17.6 LUFS before normalisation
  - not yet rendered to MP4

## Next steps, in order

1. Film 1: master the loudness (see `films.md`), render, mux, make the 720p derivative, VTT captions and poster, run QA, then send it to the critic.
2. Films 2–3: physics.force.2 "Couple, centre of gravity and circular motion", plus one more Physics lesson. Use the same pipeline, each with its own palette and motif.
3. App video feature (`app.md`, section "Video player"): media_kit is already in pubspec. Add `libmpv-dev` to the Linux apt line in `release.yml`.
4. More curated lessons and board questions (`content.md`).
5. Write the `## 1.5.0` entry in `dasu/CHANGELOG.md`, run every test, commit, then ask the owner about merging, tagging and hosting the videos.

## Open questions for the owner

- Where to host the films: GitHub release assets or Vercel Blob. Uploading needs the owner's approval.
