# Dasu lesson format (`.dasu`)

Lessons are written by hand in `content/curriculum/<subject>.dasu` and compiled with
`node scripts/app-content.mjs` into `dasu/assets/content/*.json`. Diagrams referenced
by cards live in `scripts/diagrams.mjs` (`node scripts/diagrams.mjs`).

```
@subject physics
name: Physics
short: Physics
paper: Science Paper 1
code: 521
color: #A560E8
group: core            # core | language | elective
blurb: One line for the subject picker

@section Mechanics     # optional heading shown on the path
@unit force | Force | bank: Force (moment of a force); Force
@lesson Turning effect
:card Moment of a force | diagram: phy-moment
Plain text. **bold** works. A line starting with "$ " is shown as a formula chip.
$ Moment = F × d

:mcq Question text
+ correct option
- wrong option
= Explanation shown after answering.
:tf Statement | T
:fill Sentence with a ___ blank | answer | distractor, distractor
:num Numeric question | 42 | unit
:match Prompt
left = right
:order Prompt (items in the correct order)
first
second
third
```

Bank questions (`data/questions/10.json`) whose `topic` matches a unit's `bank:` list are
attached to that unit for practice nodes, unit tests and spaced review.
