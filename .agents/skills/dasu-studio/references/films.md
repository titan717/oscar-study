# Lesson films

Every lesson gets a narrated explainer, 2–2.5 minutes long, that the app streams and caches. The look is TED-Ed and Fern. Every film is drawn by hand in SVG and GSAP and rendered with HyperFrames. The score and the effects are composed in code. The narration is the only synthetic element.

## The style, from research

- TED-Ed:
  - Each lesson has its own bespoke illustration world, with a small palette and a visual metaphor per idea.
  - It opens on a hook question.
  - Sources: [EdSurge](https://www.edsurge.com/news/2018-08-16-behind-the-scenes-of-ted-ed-s-wildly-popular-youtube-channel-for-students), [TED blog](https://blog.ted.com/einsteins-genius-gone-minimalist/), [animator's studio](https://ed.ted.com/blog/2014/05/12/inside-the-animators-studio-creating-universes-and-literally-shattering-the-earth).
- Fern:
  - matte, clay-like 3D look, soft light, a slow camera that always drifts, calm authority
  - about 164 wpm, a new shot every 2.8 s
  - Sources: [ReelPantry teardown](https://www.reelpantry.com/teardown/fern-tv-youtube-long), [Fern](https://www.watchfern.com/about).
- The Dasu blend, "print and clay":
  - warm paper, three inks per film, soft drop shadows and highlight strokes for clay depth
  - a paper-grain plate that swaps 8 times a second for a hand-printed boil, plus a vignette
  - every scene drifts and pushes in about 4.5%
  - Fraunces (soft, wonky) for headlines; Nunito 800 for labels
  - A visual beat about every 3 s, timed to the narration's pauses.
  - Each film gets its own palette and motif. Film 1 uses navy `#22385C`, coral `#E4572E` and ochre `#F0A933` on paper `#EFE6D6`.

## Layout

Sources are committed in the repo. Heavy output is regenerated and gitignored.

```
films/
  tools/build_sfx.py   the SFX set (sound-effects skill's sfxkit), shared by every film
  tools/music.py       code-composed score: felt-piano arpeggio, pad, sub, hall; moods by scene window
  tools/mix.py         narration + cues + ducked score -> audio/premix.wav
  <slug>/script/script-table.csv     id, scene, text (plain script, for captions and fact-check)
  <slug>/audio/takes/rNN.txt|flac    TTS input (with pacing marks) and the approved take
  <slug>/audio/cues.json             spot effects: {t, sfx, db, pan?, len?}
  <slug>/audio/timeline.json         written by build.mjs: take start times, scene windows, TOTAL
  <slug>/hf/build.mjs                the film: hand-drawn SVG scenes + GSAP timeline -> index.html
```

## Pipeline for one film

Work in `/home/user/workspace/films/<slug>/`, copy the sources into the repo when each stage passes, and finish every step before starting the next.

1. **Brief and fact-check.** Take the lesson's cards in `content/curriculum/<subject>.dasu`.
   - Write a 300–350 word script: a hook (an everyday puzzle), the idea, the exact board definition, one story beat (history or a person), the common mistake, a worked board-style question with units, and a three-point recap.
   - Check every claim against the syllabus and the lesson. Write "is said to" for an attributed quote.
   - Done when every sentence is either taught by the lesson or verified.
2. **Narration.** Use the host `text_to_speech` with voice `charon` (calm and deep). Make one take per script row.
   - The voice reads at about 180 wpm unless the script slows it. Write `...` between phrases and `<short pause>` between sentences, which brings it to about 144 wpm.
   - Audition with `evaluate_audio`, passing `media_type: "audio/wav"` (without it, the evaluator may claim it got no audio).
   - Join all takes and ask for a full transcript plus problems. Done when the transcript matches the script and the proper nouns and units are said correctly.
   - Trim any pause over 1 s with ffmpeg; the voice sometimes leaves a 2 s gap.
3. **Beat map.** Run `ffmpeg -af silencedetect=n=-40dB:d=0.22` on each take. The pause ends are where on-screen beats land.
4. **Scenes.** Write `hf/build.mjs`, with film 1 as the template.
   - It lays the takes on a clock (`LEAD` 1.4 s, gaps of 0.45–1.0 s, `TAIL` about 4.6 s for the end card) and defines the scene windows.
   - Draw each scene as SVG from reusable parts: a clay arrow, a turning arc, a plank, a fulcrum, a figure, labels.
   - Address beats as `T('r05', 3.7)`.
   - Vendor `gsap.min.js` into `hf/vendor/` and fonts into `hf/fonts/`, so the render never hits the network.
   - The end card is the Dasu wordmark (it already carries the character) plus "Next: …".
5. **Lint and look.** Use the HyperFrames CLI: load the hyperframes skill, which provisions it under `/tmp/hfrt`. Its wrapper is `bash ~/.perplexity/skills/hyperframes/scripts/hyperframes.sh /tmp/hfrt <cmd>`.
   - `lint .` must report 0 errors. The `nested_structure` and `too_dense` warnings are expected for one generated file.
   - Run `snapshot . --at <every beat> --no-end -o /tmp/prev/<slug> --describe false`, then read the contact sheets.
   - Done when no frame shows wrong physics, overlap, clipped text or a blank beat.
6. **Sound.**
   - Render the SFX once, from inside `films/tools/`: `python3 build_sfx.py`, then `sfx.py render project.json --output render_1` from the sound-effects skill. They land in `films/tools/render_1/master/`.
   - Write `audio/cues.json` from the same beat times.
   - Score: `python3 films/tools/music.py audio/timeline.json audio/music.wav '{"dark":[a,b],"quiet":[a,b],"lift":[a,b]}'`.
   - Mix: `python3 films/tools/mix.py films/<slug>`.
7. **Master.**
   - Two-pass `loudnorm` to −16 LUFS integrated with true peak ≤ −1 dBTP, at 48 kHz stereo. Run a measure pass first, then a linear pass with the measured values.
   - Check with `ebur128=peak=true`.
8. **Render and package.**
   - Render silent: `render . --quality high --output renders/video.mp4` at 1920×1080. 30 fps is enough for streaming illustration.
   - Mux with the master (AAC 192k, `-movflags +faststart`).
   - Make a 720p derivative for mobile streaming.
   - Build the VTT captions from the script rows, split at sentence ends, timed by each take's start and its pauses.
   - Take the poster from the title beat.
9. **Review.** Send the critic subagent the contact sheets and the MP4 path. Fix what it raises and repeat until it approves.
10. **Ship.** Add the entry to `dasu/assets/content/videos.json`. Ask the owner before you upload the MP4, VTT and poster anywhere public.

## Gotchas that cost time

- **SVG rotation.** Use `svgOrigin:'x y'` (in root SVG user units) for every SVG rotate or scale, and put it in both objects of a `fromTo`. If you skip it, the `from` state renders around 0,0 and the part jumps.
- **Scene visibility.** Every scene `<section>` except the first starts at CSS `opacity:0` and is faded in on the timeline. Without that, lint fails with `gsap_fullscreen_overlay_starts_visible`.
- **GSAP plugins.** `drawSVG` is a paid plugin and is not in core GSAP; animate opacity or `stroke-dashoffset` instead.
- **Physics first.** Check that each picture is physically right before polishing it. In the first draft Archimedes stood on the short arm of the lever. The effort goes on the long arm, and the load (the Earth) sits near the fulcrum.
- **Turning arrows.** Turning arcs around a seesaw must clear the riders; use a radius larger than half the plank.
