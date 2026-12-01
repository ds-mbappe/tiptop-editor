---
name: verify-package
description: Pack tiptop-editor and test it as a consumer would — install it in a fresh Vite + Tailwind v4 + HeroUI v3 app next to a baseline version, then compare exports, computed styles and screenshots in light and dark mode. Use before a release and after any change to packaging, vite.config.ts, peer dependencies, src/index.css or theming. Optional argument: the baseline version or tarball (default: the latest version on npm).
argument-hint: "[baseline version or .tgz]"
---

# Verify the packed library in a consumer app

Unit tests run against `src/`. This checks what npm users actually get: the tarball, installed with its peers, built by a real Vite + Tailwind app that follows the README setup.

## Steps

1. **Workspace.** Use a fresh directory in your scratchpad (or a temp dir), e.g. `<scratch>/verify-package`. Never inside the repo.
2. **Candidate.** From the repo root: `npm run build && npm pack --pack-destination <work>`. Name it `<work>/candidate.tgz`.
3. **Baseline.** `$ARGUMENTS` if given (a version → `npm pack tiptop-editor@<version>`, or a path to a `.tgz`), otherwise `npm pack tiptop-editor@latest --pack-destination <work>`. Name it `<work>/baseline.tgz`.
4. **Run the harness** (several minutes; needs Chrome, or `npx playwright install chromium`):
   ```bash
   node .claude/skills/verify-package/harness/run.mjs --work <work> --a <work>/baseline.tgz --b <work>/candidate.tgz
   ```
   It prints a Markdown report: file sizes, exports through `import` and `require`, computed-style differences, screenshot comparison, page errors.
5. **Interpret, don't just relay.**
   - **Removed exports or a `require`/`import` error** → a bug, unless the CHANGELOG announces it as breaking.
   - **Style differences** → open both screenshots of the affected theme with the Read tool and decide whether the change is intended (matches a CHANGELOG entry) or a regression.
   - **Screenshot differences with 0 style differences** → look at both images; usually antialiasing or timing. Re-run once before concluding.
   - **Page errors** in B but not in A → a regression.
   - The baseline from npm may predate fixes in `## Unreleased`; differences explained by those entries are expected.
6. **Report** a short verdict: what was compared (versions), what changed, whether each change is intended, and the paths of any screenshots worth a human look.

## Extending

The test page is `harness/consumer/src/main.jsx` (one of every block type). Add content there when a new block or mark ships, and add selectors to `SELECTORS` in `harness/capture.mjs`. Keep interactions in `capture.mjs` limited to ones that are reliable under automation (the bubble menu closes on automated clicks; check it by hand in Storybook instead).
