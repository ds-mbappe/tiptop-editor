---
name: release
description: Prepare a tiptop-editor release (version bump, CHANGELOG, release PR) and, once merged, tag it so CI publishes to npm. Takes an optional version, e.g. "/release 4.0.0".
disable-model-invocation: true
argument-hint: "[version]"
---

# Release tiptop-editor

Follow RELEASING.md. This command adds the checks around it. Requested version: `$ARGUMENTS` (if empty, propose one).

## Phase 1: prepare the release PR

1. **State of the repo.** Run `git status`, `git fetch --tags`, find the last tag (`git describe --tags --abbrev=0`) and read `git log <last-tag>..HEAD --oneline`. Stop and ask if the working tree has unrelated uncommitted changes.
2. **Version.** Read the `## Unreleased` section of `CHANGELOG.md`.
   - Any `BREAKING` entry → major. New exports/options → minor. Otherwise patch.
   - If a version was requested and it contradicts this (e.g. a patch with breaking entries), say so and ask before continuing.
   - Check it isn't already on npm: `npm view tiptop-editor@<version> version` must fail.
3. **CHANGELOG.** Cross-check `## Unreleased` against the commits since the last tag: every user-facing commit should be there, written for users. Then rename the section to `## <version> - <today, YYYY-MM-DD>`, add `Diff baseline: \`<last-tag>\`` under it, and add a fresh `## Unreleased` with `- Nothing yet.` above it. Keep the `### Breaking Changes` / `### Added` / `### Fixed` / `### Changed` headings that apply.
4. **package.json.** Set `"version"`, then `npm install --package-lock-only` so the lockfile matches.
5. **README.** If the release adds or changes public API, check the README covers it.
6. **Checks.** `npm run lint && npm run typecheck && npm test && npm run build`, and `node scripts/extract-changelog.mjs v<version> /tmp/notes.md` to preview the GitHub release notes. For packaging/CSS changes, suggest `/verify-package` first.
7. **PR.** Branch `release/v<version>`, commit `release: v<version> - <one-line summary>`, push, `gh pr create`. Show the PR link and stop: the maintainer merges it.

## Phase 2: tag (only when the user says the PR is merged)

1. `git checkout master && git pull`, confirm the release commit is there and `package.json` has the version.
2. **Ask for explicit confirmation before pushing the tag**: it publishes to npm, which cannot be undone.
3. `git tag v<version> && git push origin v<version>`.
4. Watch the "Publish to npm" workflow (`gh run watch`) and report: npm version (`npm view tiptop-editor version`) and the GitHub release URL.

Never run `npm publish` yourself.
