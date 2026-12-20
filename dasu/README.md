# Dasu app

A native Flutter app for ICSE Class 10 preparation. It contains no web views: lessons, the PDF viewer (pdfrx), sounds and animations are all native.

## Features

- One learning path per subject (12 subjects) with lessons, practice, chests and unit tests
- Exercise types: multiple choice, true or false, fill the gap, number answer, matching, ordering
- Concept cards with diagrams before new ideas, then one question at a time
- Streaks with freezes, 3 hearts, XP, gems, daily quests, 8 league tiers, a shop
- Personalisation: spaced repetition, a mistakes deck and weak-topic practice, all on device
- Bundled CISCE ICSE 2027 specimen papers with an exam timer. Syllabuses open on cisce.org
- Ask Oscar: AI tutor through `https://oscar-study.vercel.app/api/ask` (persona `dasu`)
- Auto updates: the app checks GitHub releases. On Android it downloads and installs the APK; desktop builds open the download

## Code map

| Path | Purpose |
|--|--|
| `lib/main.dart` | App shell, navigation (bottom bar on phones, sidebar on desktop) |
| `lib/theme.dart` | Colours, type (Baloo 2 + Nunito), light and dark palettes |
| `lib/data/content.dart` | Loads compiled courses from `assets/content` |
| `lib/data/progress.dart` | XP, streaks, hearts, gems, leagues, review schedule, saved locally |
| `lib/engine/engine.dart` | Builds lessons and personalised practice sets |
| `lib/services/services.dart` | Oscar client, updater, sound effects |
| `lib/ui/screens/` | Learn, lesson, complete, practice, papers, ask, league, shop, profile, onboarding |
| `assets/` | Mascot, icons, diagrams, sounds, content JSON, papers |

## Build

```
cd ..; node scripts/diagrams.mjs && node scripts/app-content.mjs   # recompile content
cd dasu
flutter pub get
flutter run                     # or: flutter build apk | linux | windows | macos --release
```

To publish, push a tag like `v1.0.1` after bumping `version` in `pubspec.yaml` and adding a `## 1.0.1` section to `CHANGELOG.md`. The release workflow signs the Android APK with the keystore stored in repository secrets.

## Writing content

Courses live in `content/curriculum/<subject>.dasu`. Each lesson has concept cards (text, formula, diagram, tip) and questions. A `match` question needs at least 3 pairs. Run the two compile scripts afterwards.
