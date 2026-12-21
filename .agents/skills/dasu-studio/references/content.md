# Content: lessons, cards and board questions

## Where it lives

- `content/curriculum/<subject>.dasu`: the course for each of the 12 subjects.
- `content/board/<subject>.dasu`: board-style questions, plus `frequency.json` (how often each topic appears on papers).
- `data/questions/`: the practice bank. It grows daily through `.github/workflows/grow.yml`.
- Compile into the app with `node scripts/diagrams.mjs && node scripts/app-content.mjs`.
  - Output goes to `dasu/assets/content/*.json` and `dasu/assets/diagrams/*.svg`.
  - Never edit that output by hand.
  - Before 1.5 work the totals were 462 lessons, 914 cards, 3862 authored questions and 1331 board questions. Report the new totals after every content change.

## `.dasu` format

```
@subject physics            header: name, short, paper, code, color, group, order, blurb
@section Mechanics
@unit force | Force | bank: Force (moment of a force); Force    bank = practice-bank topics
@lesson Turning effect of a force
:card Moment of a force | diagram: phy-moment     body is markdown; **bold** for key terms
$ Moment = Force × perpendicular distance          formula line
:mcq Question stem
+ correct option
- wrong option
= explanation shown after answering
:tf Statement. | T            (or F)
:fill Sentence with ___ blank. | answer | distractor, distractor
:num Question. | 10 | N m     numeric answer and unit
:match                        at least 3 pairs
```

- A lesson's id is `<subject>.<unit>.<n>`, for example `physics.force.1`. Lesson films and `videos.json` use the same id.
- Diagrams are drawn in code in `scripts/diagrams.mjs`, keyed by id (for example `phy-moment`). Label every quantity a board answer must name, and draw a measure only once.

## Writing lessons to board standard

- Teach one idea per card, in plain words first, then the exact definition the marking scheme rewards.
- End each concept with its common mistake.
- Put board-style questions inside the lesson, written in the board's command words: state, define, give a reason, calculate, draw.
  - Match them to specimen and model paper difficulty.
  - Every numerical shows its working in the explanation, with units.
- Cover every type of learning a topic needs: concept cards, diagrams, mcq, tf, fill, num and match. Topics with numericals get at least two `:num` questions.
- Check each lesson against the current ICSE syllabus and the CISCE specimen papers (Papers tab: "Specimen '27"). When an official source is used, link it; never rehost it.
