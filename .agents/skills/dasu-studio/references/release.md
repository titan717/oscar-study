# Release: shipping a version

1. Bump the version in `dasu/pubspec.yaml` as `x.y.z+build`.
2. Add a `## x.y.z` entry at the top of `dasu/CHANGELOG.md`, written for students: what is new and what is fixed.
3. Run every gate until it is green:
   - `cd dasu && flutter analyze`: 0 errors, 0 warnings
   - `flutter test`: the curation, model_paper, planner and svg_assets tests
   - the shots harness, separately (see `app.md`)
   - `npm test` at the repo root
   - `./node_modules/.bin/tsc --noEmit -p .`
4. Commit on the release branch with the trailer `Co-authored-by: Perplexity <noreply@perplexity.ai>`, then push the branch.
5. Ask the owner before you merge to `main`, before you push the tag `vx.y.z`, and before you upload any public asset.
   - The tag runs `release.yml`, which builds and publishes every platform.
   - Installed apps then update themselves.
6. After the owner approves and the tag builds, confirm that the release page lists every platform artefact.
