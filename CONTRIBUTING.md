# Contributing to Tiptop Editor

Thanks for your interest in contributing! Bug reports, feature ideas, docs improvements and pull requests are all welcome.

By participating in this project you agree to abide by our [Code of Conduct](./CODE_OF_CONDUCT.md).

## Ways to contribute

- **Report a bug**: open an issue using the *Bug report* template. A minimal reproduction (a StackBlitz/CodeSandbox link, or a Storybook story) makes it much faster to fix.
- **Suggest a feature**: open an issue using the *Feature request* template and describe the use case before writing code, so we can agree on the API first.
- **Ask a question**: use [GitHub Discussions](https://github.com/ds-mbappe/tiptop-editor/discussions) rather than issues.
- **Fix something**: issues labelled [`good first issue`](https://github.com/ds-mbappe/tiptop-editor/labels/good%20first%20issue) and [`help wanted`](https://github.com/ds-mbappe/tiptop-editor/labels/help%20wanted) are a good place to start. Comment on the issue so others know you are working on it.
- **Security issues**: please do **not** open a public issue. Follow [SECURITY.md](./SECURITY.md) instead.

## Development setup

Requirements:

- Node.js **20** or newer (CI uses Node 24)
- npm (the repository uses `package-lock.json`)

```bash
git clone https://github.com/<your-username>/tiptop-editor.git
cd tiptop-editor
npm ci
```

### Useful scripts

| Command | What it does |
| ------- | ------------ |
| `npm run storybook` | Starts Storybook on http://localhost:6006. This is the main place to develop and try features. |
| `npm run dev` | Starts the Vite playground (`src/App.tsx`) |
| `npm run lint` | Runs ESLint |
| `npm run typecheck` | Runs the TypeScript compiler without emitting |
| `npm test` | Runs the unit tests once (Vitest) |
| `npm run test:watch` | Runs the unit tests in watch mode |
| `npm run build` | Builds the library into `dist/` |
| `npm run build:analyze` | Builds and writes a bundle size report to `stats.html` |

### Using Claude Code

The repository includes a [`CLAUDE.md`](./CLAUDE.md) with the project's rules and two commands:

- `/verify-package`: packs the library and compares it with the latest npm version in a fresh Vite + Tailwind + HeroUI app (exports, computed styles, screenshots in light and dark mode). Worth running for any change to the build, peer dependencies, `src/index.css` or theming.
- `/release`: maintainers only; prepares a release PR and tags it once merged.

### Project structure

```
src/
├── index.ts               # Public entry point: everything exported here is public API
├── types.ts               # Public types (props, options, comment types…)
├── helpers.ts             # Public helpers (getDocumentMap, applyTargetedUpdate…)
├── components/
│   ├── editor/            # <TiptopEditor />, context, drag handle, default extensions
│   ├── menus/             # Bubble / selection menus
│   ├── comment/           # Comments provider, hooks and UI
│   └── ui/                # Small shared UI primitives
├── extensions/            # Custom Tiptap extensions (slash command, emoji, image, comments…)
├── App.tsx, main.tsx      # Local playground only (not part of the package)
├── index.css              # Editor styles shipped as tiptop-editor.css (no Tailwind preflight, no HeroUI styles)
└── dev.css                # Tailwind + HeroUI for the playground and Storybook, like a host app (not shipped)
```

## Making a change

1. Fork the repository and create a branch from `master`:
   ```bash
   git checkout -b fix/link-menu-position
   ```
2. Make your change. Keep pull requests focused: one fix or feature per PR.
3. If you change behaviour or add a feature, add or update a **Storybook story** in `src/**/*.stories.tsx` and, where it makes sense, a **unit test** (`*.test.ts(x)`).
4. If you change the public API (anything exported from `src/index.ts`), update the **README**.
5. Add an entry under `## Unreleased` in **[CHANGELOG.md](./CHANGELOG.md)** describing the change from a user's point of view. Prefix breaking changes with `**BREAKING:**`.
6. Make sure everything passes locally:
   ```bash
   npm run lint && npm run typecheck && npm test && npm run build
   ```
7. Push your branch and open a pull request. Fill in the PR template.

### Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add strikethrough button to the text selection menu
fix: keep the link menu inside the viewport
docs: document the slots API
build: externalize @heroui/react
feat!: remove the webview bundle      ← "!" marks a breaking change
```

Common types: `feat`, `fix`, `docs`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`.

## Code style

- TypeScript, strict mode. Avoid `any` in public types.
- Follow the existing ESLint configuration (`npm run lint`).
- Components use [HeroUI v3](https://www.heroui.com/) and Tailwind CSS v4 classes. Prefer HeroUI components over custom ones.
- `react`, `@heroui/react` and every `@tiptap/*` package are **externals**: never import something in a way that would bundle a second copy of them.
- Styles: keep `src/index.css` limited to editor styles. Don't `@import "tailwindcss"` or `@import "@heroui/styles"` there, since the host app already loads them. Use HeroUI color tokens (`bg-surface`, `text-foreground`, `border-accent`…) so the editor follows the host's theme.

## Releases

Releases are made by the maintainer. See [RELEASING.md](./RELEASING.md).

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](./LICENSE).
