# tiptop-editor

Notion-like React editor published to npm as `tiptop-editor`: Tiptap v3 + HeroUI v3 + Tailwind CSS v4. A library, not an app: consumers install it next to their own React, HeroUI, Tailwind and Tiptap.

## Commands

```bash
npm run lint && npm run typecheck && npm test && npm run build   # what CI runs
npm run storybook         # main place to try changes (http://localhost:6006)
npm run build:analyze     # bundle report in stats.html
```

Project commands: `/verify-package` (test the packed library in a fresh consumer app), `/release` (prepare a version).

## Rules that are easy to break

- **Public API = `src/index.ts`.** Anything exported there needs a README section and a CHANGELOG entry. Types live in `src/types.ts`.
- **Every dependency and peer dependency is external** (`vite.config.ts` derives the list from `package.json`). Never bundle a copy of React, `@heroui/react` or any `@tiptap/*` package: duplicated Tiptap/ProseMirror instances break `instanceof` checks and schemas. Import ProseMirror through `@tiptap/pm/*`, never `prosemirror-*` directly.
- **`src/index.css` ships as `dist/tiptop-editor.css` and must stay editor-only.** Never `@import "tailwindcss"` or `@import "@heroui/styles"` there: the host app loads them. Playground and Storybook get them from `src/dev.css`.
- **HeroUI v3 variables only:** `--foreground`, `--background`, `--accent`, `--surface`… (full colors, use as `var(--x)`). The v2 names (`--heroui-*`) do not exist and silently produce transparent colors. Editor palette variables `--text-color-*` hold bare HSL channels (`hsl(var(--text-color-gray))`).
- **Dark mode** works through HeroUI's theme variables; check both themes for visual changes.
- **Menus follow the enabled extensions.** Any button or command tied to an extension must check it through `src/components/editor/availability.ts` (`hasExtension`, `getAvailableCommandGroups`…), so `builtInExtensions: { x: false }` never leaves a dead button. Built-in commands live in `commandGroups` (`src/constants.ts`).
- **Editor recreation:** options that shape extensions are compared by value (`serializeEditorOptions`), so inline objects/functions don't recreate the editor; keep it that way and cover it with a test.
- **Comments:** `CommentsProvider` shares the editor through an internal bridge context so `useCommentActions()` works outside the editor tree. Side effects (like `onCommentsChange`) belong in effects, never in state updaters.
- **Bundles:** ES (`tiptop-editor.es.js`) + UMD as `.cjs` (the package is `"type": "module"`). Both start with `"use client"`.

## Workflow

- `master` is protected: work on a branch, open a PR, CI must pass. Commit messages follow Conventional Commits (`feat:`, `fix:`, `feat!:` for breaking).
- Every user-facing change gets an entry under `## Unreleased` in `CHANGELOG.md`, from the user's point of view, prefixed `**BREAKING …**` when it is.
- Tests: Vitest + jsdom + Testing Library, next to the code (`*.test.ts(x)`). Prefer testing through the real `TiptopEditor` or a Tiptap `Editor`. The jsdom "HTMLCanvasElement getContext" warning is harmless.
- For packaging, CSS or theming changes, unit tests are not enough: run `/verify-package`.
- Never run `npm publish`: pushing a `vX.Y.Z` tag publishes through CI (see RELEASING.md).
