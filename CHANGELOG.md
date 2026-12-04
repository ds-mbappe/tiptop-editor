# Changelog

## Unreleased

### Added

- **`editorOptions.imgUploadMaxSize` and `editorOptions.imgUploadMimeTypes`: set the image upload limits.** They default to 5 MB and PNG/JPEG as before. The upload block's hint shows the configured size and its file picker offers only the accepted types.

### Fixed

- **Pasting or dropping an image into the text did nothing.** A pasted image now gets an upload block at the cursor, and a dropped one where it is dropped, each uploading with its progress, within the configured limits.
- **An image of a type that isn't accepted is refused with a message** when pasted or dropped, instead of being ignored.
- **The size limit reads the same everywhere:** the upload block's hint and the "file too large" message both show it with one decimal (`0.5MB` rather than `1MB`), and a file exactly at the limit is accepted.

## 4.1.1 - 2026-12-04

Diff baseline: `v4.1.0`

### Fixed

- **The `/` slash menu and the `:` emoji menu closed as soon as they opened** when the editor re-rendered, for example inside a controlled form that re-renders on each change. The drag handle re-registered its plugin on every render, which rebuilt every plugin view and closed the open menu.

## 4.1.0 - 2026-12-02

Diff baseline: `v4.0.0`

### Added

- **`editorOptions.builtInExtensions`: configure or turn off the built-in extensions.** Each key (`starterKit`, `lists`, `placeholder`, `codeBlock`, `horizontalRule`, `color`, `highlight`, `textAlign`, `subscript`, `superscript`, `emoji`, `table`, `image`) takes `false` or the extension's options, merged over the editor's defaults. Turning one off also removes its slash commands, "Transform into" entries and menu buttons. A built-in can be replaced by turning it off and adding your own through `extraExtensions`.
- **`editorOptions.slashCommands`: customize the `/` menu.** A function receiving the enabled built-in groups and returning the groups to show, to add your own commands (for your own extensions) or remove and reorder entries. Commands can declare `keywords` matched by the query.
- Command icons accept a React element as well as a lucide icon name.
- New exported types: `TiptopBuiltInExtensions`, `SlashCommandItem`, `SlashCommandGroup`, `TiptopIcon`, `LucideIconName`.

### Changed

- The exported type `SlashCommandGroupCommandsProps` (now also exported as `SlashCommandItem`) types `icon` as `TiptopIcon` (a lucide icon name or a React element) instead of `string`, and gains an optional `keywords` field.

### Fixed

- **The editor was recreated on every render** when `imgUploadHeaders` or `imgUploadResponseKey` were passed inline (as in the README examples), losing the cursor position and undo history. Upload and extension options are now compared by value.

## 4.0.0 - 2026-12-02

Diff baseline: `v3.1.0`

### Breaking Changes

Apps that follow the README setup and install with npm 7+ need no code changes. Check these if you use pnpm/Yarn, rely on the editor's stylesheet for HeroUI styles, deep-import the UMD file, or render the editor without `content`.

1. **Peer dependencies: `@tiptap/pm` replaces the 12 `prosemirror-*` peers**, and the unused `yjs` / `y-prosemirror` peers are removed. npm 7+ installs `@tiptap/pm` automatically (`@tiptap/core` already requires it). You can remove the `prosemirror-*`, `yjs` and `y-prosemirror` packages from your app if you only installed them for this editor.
2. **Styles: `tiptop-editor.css` no longer bundles Tailwind's preflight or HeroUI's component styles.** It now contains only the editor's own rules and the utilities its components use (**479 KB → 19 KB**). Apps that follow the setup guide (`@import "tailwindcss"; @import "@heroui/styles";`) see no visual change. If your app relied on the editor stylesheet for HeroUI's styles, add those two imports to your CSS entry file.
3. **The CommonJS/UMD bundle is now `dist/tiptop-editor.umd.cjs`** (was `tiptop-editor.umd.js`). `require('tiptop-editor')` picks it up automatically; only direct deep imports of the old file need updating.
4. **The editor starts empty when no `content` is given**, showing its placeholder ("Write something, or type '/' for commands.") instead of the text "This is just a content". Pass `editorOptions.content` to set initial content.

### Changed

- **Every dependency and peer dependency is now external.** Previously `@tiptap/core`, `@tiptap/pm`, `@tiptap/extension-table`, `@tiptap/extension-text-align`, `@tiptap/extension-file-handler` and `react/jsx-runtime` were bundled into the package, so apps ended up with two copies of Tiptap core. The ES bundle drops from ~184 KB to ~88 KB.
- The UMD bundle no longer embeds the stylesheet as a JS string (**539 KB → 60 KB**). Import `tiptop-editor/dist/tiptop-editor.css` as documented.
- The published package no longer contains the playground's `App.d.ts`, `main.d.ts` and `vite.svg`.
- The repository is now set up for contributions: MIT `LICENSE`, contributing guide, code of conduct, security policy, issue and PR templates, and CI on every pull request.

### Added

- **`"use client"` directive** at the top of both bundles: `TiptopEditor` and the comment components can be imported from React Server Components (Next.js App Router) without a wrapper.
- README: documentation for `getDocumentMap`, `applyTargetedUpdate` and `applyTargetedUpdates`, and for the `showCommentMenu` / `commentMenuLabel` options.

### Fixed

- **`applyTargetedUpdate` / `applyTargetedUpdates` now preserve marks** when a plain-text replacement starts at the beginning of a marked range (e.g. replacing a whole **bold** word). Previously the marks of the preceding text were used, so the formatting was lost.
- **`useCommentActions()` now works outside the editor's React tree**, e.g. in a sidebar rendered next to `TiptopEditor` inside the same `CommentsProvider` (the layout shown in the README). Previously the editor was not found there, so `submit`, `resolve` and `remove` silently did nothing.
- **`onCommentsChange` is called exactly once per change.** It was called from inside a React state updater, which React runs twice in StrictMode, so apps saw duplicate API calls in development.
- **Colors from HeroUI v2 variables**: the drop cursor shown while dragging blocks used `--heroui-primary`, which does not exist in HeroUI v3, so it was invisible; it now uses the theme's `--accent` color. The "Default text" / "Default background" swatches in the color menus now render with the theme's foreground and background colors.
- `TiptopEditor` shows up as `TiptopEditor` in React DevTools (its display name was misspelled `TiptapEditor`).
- The image uploader logs a prefixed `console.warn` instead of a stray `console.log` when the node to update is gone.
- **`require('tiptop-editor')` returned no exports.** The package is `"type": "module"`, so Node loaded the `.js` UMD file as an ES module; and CommonJS dependencies' default exports were not unwrapped (`.configure is not a function`). Both are fixed.

## 3.1.0 - 2026-09-16

### Changed

- **BREAKING (peer dependency): `@heroui/react` is now a peer dependency, no longer bundled.** It has been added to the build's `external` list (matching `lucide-react`, `framer-motion`, etc.) and moved from `dependencies` to `peerDependencies`. Consumers must install `@heroui/react` themselves (most already do). This makes the editor use the consumer's single React-Aria instance, which is required for slot-injected `Dropdown` items (e.g. `dragHandleDropdown`) to be collected by the editor's menus — previously such items failed at runtime with "MenuItem cannot be rendered outside a collection". Side benefit: the ES bundle drops from ~538 KB to ~180 KB.

## 3.0.0 - 2026-06-08

Diff baseline: `v2.4.5`

### Removed

- **BREAKING: `tiptop-editor/webview` export** — the React Native WebView bundle (`editorHtml`) and its build pipeline (`src/webview/`, `vite.webview.config.ts`, `scripts/bundle-webview.mjs`) have been removed. The mobile app now uses `@10play/tentap-editor` instead of this hand-rolled WebView bridge. Consumers importing from `tiptop-editor/webview` must migrate to another React Native rich-text editor.

## 2.4.5 - 2026-06-07

Diff baseline: `v2.4.4`

### Fixed

- **Code block color in dark mode** — `.tiptap pre` had a hardcoded slate-blue background (`#1f2937`) that clashed with the WebView's dark background (`#141414`). It now uses a neutral dark surface (`#1c1c1e`) that matches the host app's dark theme.

## 2.4.4 - 2026-06-07

Diff baseline: `v2.4.3`

### Added

- **`CONTENT_HEIGHT` bridge message** — the WebView now observes `#root`'s size with a `ResizeObserver` and emits `{ type: 'CONTENT_HEIGHT', height }` whenever it changes. Lets the host size the WebView to fit its content and own scrolling with a single outer `ScrollView`, instead of nesting two competing scroll views (the page's and the editor's internal one).

## 2.4.3 - 2026-06-07

Diff baseline: `v2.4.2`

### Fixed

- **`SET_CONTENT` triggered an unwanted autosave loop** — `editor.commands.setContent()` defaults to `emitUpdate: true`, so loading a draft's existing content into the WebView fired `onUpdate` → `CONTENT_CHANGE`, which the host app treats as a user edit and autosaves. Loading content is now passed `{ emitUpdate: false }`, so initial content no longer triggers a save round-trip.
- **Bridge failures were silently swallowed** — malformed/oversized `postMessage` payloads that failed `JSON.parse`, and content that `editor.commands.setContent()` rejected, were dropped without any signal. Both paths now emit a `BRIDGE_ERROR` message (`{ type: 'BRIDGE_ERROR', context, message }`) back to the host so failures surface instead of presenting an empty editor.



Diff baseline: `v2.4.1`

### Fixed

- **Editor failed to mount in WebView (`React error #299: Target container is not a DOM element`)** — `scripts/bundle-webview.mjs` stripped `type="module"` from the inlined `<script>` tag. Module scripts execute deferred (after the document finishes parsing); a regular inline `<script>` in `<head>` runs synchronously during parsing — before `<body>`/`#root` exist — so `createRoot(document.getElementById('root'))` threw and the WebView rendered a blank page. Fixed by keeping `type="module"` on the inlined script.

## 2.4.1 - 2026-06-07

Diff baseline: `v2.4.0`

### Fixed

- **Corrupted WebView bundle (`dist/webview/editor.js`)** — `scripts/bundle-webview.mjs` inlined the bundled JS/CSS into the HTML template via `String.replace(regex, templateString)`. Because the minified bundle contains literal `$&`, `` $` ``, `$'` sequences, `String.replace` interpreted them as special replacement patterns and spliced fragments of the HTML template into the middle of the JS, producing an unparsable `editorHtml` (the WebView rendered raw JS source as text). Fixed by passing replacement functions instead, which insert the strings literally.

## 2.4.0 - 2026-06-07

Diff baseline: `v2.3.5`

### Added

- **React Native WebView bundle** — new `build:webview` script and `vite.webview.config.ts` that produce a fully self-contained, dependency-inlined HTML bundle (`dist/webview/editor.js`) for embedding the editor inside a `react-native-webview`. The bundle includes StarterKit, ListKit, HorizontalRule, CodeBlock (with lowlight), Highlight, TextAlign, Subscript, Superscript, and Placeholder — all features available in the web editor except drag handle, slash command, image upload, tables, emoji, and comments (those can be added incrementally).
- **`./webview` package export** — importable as `tiptop-editor/webview`, exports `editorHtml: string` (the self-contained HTML) ready to pass to `<WebView source={{ html: editorHtml }} />`.
- **Bidirectional postMessage bridge** — the WebView page listens for `SET_CONTENT`, `GET_CONTENT`, `SET_EDITABLE`, and `EXEC` messages from React Native and emits `READY`, `CONTENT_CHANGE`, `CONTENT_RESPONSE`, `SELECTION_CHANGE`, `FOCUS`, and `BLUR` back. Toolbar commands mapped: `toggleBold`, `toggleItalic`, `toggleStrike`, `toggleCode`, `toggleH1`, `toggleH2`, `toggleH3`, `toggleBulletList`, `toggleOrderedList`, `toggleBlockquote`, `toggleCodeBlock`, `undo`, `redo`.

## 2.3.5 - 2026-05-21

Diff baseline: `v2.3.4`

### Added

- `commentMenuLabel` option on `TiptopEditor` — overrides the tooltip text on the "Add comment" button in the `CommentSelectionMenu`. Defaults to `"Add comment"`.

## 2.3.4 - 2026-05-21

Diff baseline: `v2.3.3`

### Fixed

- **Slash and emoji menus dismiss modals on click** — Added `data-react-aria-top-layer="true"` to the floating elements for both the slash command and emoji suggestion menus. React Aria uses this attribute to identify overlays that should not trigger modal dismissal when clicked inside them.

## 2.3.3 - 2026-05-05

Diff baseline: `v2.3.2`

### Fixed

- **Drag handle crash on unmount** — The `@tiptap/extension-drag-handle` plugin moves the drag-handle DOM element out of the React tree at runtime (`wrapper.appendChild(element)`). React's fiber still tracks the element under its original host, so on unmount it calls `host.removeChild(element)` — which throws because the element has already been re-parented. A `useLayoutEffect` cleanup now moves the element back into its React host node before React recurses into child deletion, letting `removeChild` succeed.

## 2.3.2 - 2026-05-05

Diff baseline: `v2.3.1`

### Fixed

- **Slash and emoji menus close immediately on navigation keys** — `onKeyDown` now intercepts `ArrowUp`, `ArrowDown`, and `Enter` even before the React component's ref is set. In React 18, `ReactRenderer` schedules rendering asynchronously, so `reactRenderer.ref` is `null` for at least one event loop tick after the menu opens. Pressing a navigation key in that window previously fell through to ProseMirror, which moved the cursor and exited the suggestion before the list became interactive.

## 2.3.1 - 2026-05-05

Diff baseline: `v2.3.0`

### Fixed

- **Crash when typing `/` or `:`** — `onUpdate`, `onKeyDown`, and `onExit` in both the slash command and emoji suggestion handlers now guard against `reactRenderer` being `undefined`. The crash occurred when `onStart` returned early (because `props.clientRect` was falsy) and the plugin was later destroyed or the suggestion exited — the editor then called `onExit` on an uninitialised renderer.

## 2.3.0 - 2026-05-04

Diff baseline: `v2.2.0`

### Breaking Changes

- None identified.

### Added

- **Link preview in edit mode.** Placing the cursor inside a linked text (without making a selection) now shows a floating bubble menu with the URL, an "Open in new tab" button, and a "Remove link" button. The preview is hidden while text is selected so it does not conflict with the main TextSelectionMenu.

### Fixed

- **BubbleMenu z-index.** All floating selection menus (TextSelectionMenu, TableSelectionMenu, CommentSelectionMenu) now correctly appear above content with high z-index such as fixed navbars. The fix applies `z-index: 9999` to the outer positioned wrapper that Tiptap controls, which was previously left without an explicit z-index.
- **Slash command menu height.** Added the `size()` Floating UI middleware so the slash command menu is capped to the available viewport height when triggered near the top or bottom of the screen. The menu scrolls internally and keeps its rounded corners.
- **Link popover closes after setting a URL.** The link input popover in the TextSelectionMenu now closes automatically when the URL is confirmed (Enter key or confirm button), instead of staying open.

## 2.2.0 - 2026-04-30

Diff baseline: `v2.1.0`

### Breaking Changes

- None identified.

### Added

- **Comment system.** A full inline and block comment system designed for review / view mode.
  - `CommentsProvider` — context provider that holds all comment state. Accepts `initialComments` and an `onCommentsChange` callback for backend sync.
  - `useComments()` — read and mutate comment state (add, remove, resolve, reply, set active).
  - `useCommentActions()` — `submit`, `resolve`, and `remove` helpers that coordinate the Tiptap mark and the context in one call.
  - `CommentMark` — inline Tiptap mark that highlights a text range with a `data-comment-id` attribute.
  - `NodeCommentExtension` — block-level Tiptap extension that attaches a comment to a whole node.
  - `CommentSelectionMenu` — bubble menu shown on text selection in view mode with an "Add comment" button.
  - `showCommentMenu` option on `TiptopEditor` — when `true`, registers the comment extensions and renders the selection menu.
  - New exported types: `TiptopComment`, `TiptopCommentReply`, `PendingComment`, `CommentsContextValue`.

### Fixed

- Emoji suggestion menu (`:` trigger) now renders above overlapping content. `z-index: 9999` added to the floating wrapper element, matching the existing fix for the slash command menu.
- Slash command menu (`/` trigger): `z-[9999]` removed from the `SlashCommandList` container CSS class — z-index is now applied at the floating wrapper level by `updatePosition`, which is the correct layer.

### Changed

- `TextSelectionMenu`: removed hover-delay and fade-animation logic (`isVisible`, `isAnimating`, `timeoutRef`, `isHoveringRef`). The menu now relies on BubbleMenu's native show/hide behavior.

## 2.1.0 - 2026-04-28

Diff baseline: `v2.0.0`

### Breaking Changes

- None identified.

### Added

- `imgUploadHeaders` option on `editorOptions` — pass a `Record<string, string>` of HTTP headers (e.g. `Authorization`) to include in every image upload request. Documented in README.

### Fixed

- Code block background is now a solid `bg-neutral-900` (light mode) / `bg-neutral-800` (dark mode) with `text-neutral-100`, replacing the previous semi-transparent `bg-foreground/50` that caused a blur effect and made text invisible in dark mode.
- Drag handle dropdown actions (duplicate block, delete, copy to clipboard, reset formatting) now execute correctly. The `onAction` handler was previously only calling `console.log`.
- Slash command `/` menu now appears above dialogs and modals. Positioning strategy switched from `absolute` to `fixed` and z-index raised to `9999`.

## 2.0.0 - 2026-04-03

Diff baseline: `v1.6.5`

### Breaking Changes

- **HeroUI v3.** The package now depends on `@heroui/react ^3`. Consumers must upgrade their HeroUI installation. Key differences from v2:
  - No `HeroUIProvider` is required — remove it from your app root.
  - CSS is now imported with `@import "@heroui/styles"` instead of the v2 Tailwind plugin. Add this import to your own CSS entry file alongside `@import "tailwindcss"`.
  - Component APIs use the new compound-component pattern (e.g. `Popover.Content`, `Dropdown.Section`, `Toast.Provider`). If you were relying on internal HeroUI component structure for custom styling, review the v3 docs.
  - `EditorButtonProps.variant` and `color` props use HeroUI v3 values (`"ghost"`, `"primary"`, etc.) instead of v2 values.
- **`slots.dragHandleDropdown` requires a `Dropdown.Section` parent.** Custom items injected into the drag-handle dropdown must be wrapped in `<Dropdown.Section>` to render correctly.

### Added

- `slots.dragHandleDropdown` — inject custom items after the first section of the drag handle dropdown. Must be a `<Dropdown.Section>` node.

### Fixed

- "Default background" highlight color button now calls `unsetHighlight()` instead of calling `toggleHighlight({ color: 'hsl()' })`, which previously applied a yellow highlight.
- "Default text" color button now always calls `unsetColor()` regardless of active state.
- Text selection bubble menu now appears when selecting all content with Ctrl+A. ProseMirror's `AllSelection` is now handled alongside `TextSelection` in `isTextSelected` and `hasTextNodeInSelection`.

### Changed

- Replaced `hero.ts` Tailwind plugin with `@import "@heroui/styles"` in `index.css`. The plugin file has been removed.
- `Toast.Provider` replaces `ToastProvider` from HeroUI v2.
- Storybook decorator no longer wraps stories in `HeroUIProvider` (not needed in v3).

## 1.6.5 - 2026-03-24

Diff baseline: `v1.6.4`

### Breaking Changes

- None identified.

### Fixed

- `TextSelectionMenu` and `TableSelectionMenu` no longer appear in view mode when text is selected. Added `editor.isEditable` guard to both `shouldShow` callbacks.

## 1.6.4 - 2026-03-24

Diff baseline: `v1.6.3`

### Breaking Changes

- None identified.

### Fixed

- Fixed `NotFoundError: removeChild` crash caused by `TiptopDragHandle` unmounting while the `DragHandlePlugin` had already moved its DOM element to a separate wrapper outside React's tree. All three overlay components (`TiptopDragHandle`, `TextSelectionMenu`, `TableSelectionMenu`) are now kept permanently mounted for the lifetime of the editor — each handles its own visibility based on editor state.

## 1.6.3 - 2026-03-24

Diff baseline: `v1.6.2`

### Breaking Changes

- None identified.

### Fixed

- Fixed `NotFoundError: removeChild` crash when toggling between edit and view mode. Extracted `editable` from editor options so changing it no longer triggers editor recreation. `TextSelectionMenu` and `TableSelectionMenu` are now kept mounted at all times — `BubbleMenu` already suppresses itself when the editor is not editable, so there is no visual change in view mode.

## 1.6.2 - 2026-03-23

Diff baseline: `v1.6.1`

### Breaking Changes

- None identified.

### Fixed

- Removed wrapper `div` from `PopoverTrigger` in `ColorButtonMenu` and `MoreOptionsButtonMenu`, using `Button` directly as the trigger to fix popover rendering issues.

## 1.6.1 - 2026-03-23

Diff baseline: `v1.6.0`

### Breaking Changes

- None identified.

### Fixed

- Changed `z-1` to `z-2` on popover trigger wrappers in `ColorButtonMenu`, `LinkButtonMenu`, and `MoreOptionsButtonMenu` to fix selection menu popovers not appearing.

## 1.6.0 - 2026-03-23

Diff baseline: `v1.5.0`

### Breaking Changes

- None identified.

### Fixed

- Added `z-1` to popover trigger wrappers in `ColorButtonMenu`, `LinkButtonMenu`, and `MoreOptionsButtonMenu` to fix selection menu popovers rendering behind editor content.

## 1.5.0 - 2026-03-23

Diff baseline: `v1.4.0`

### Breaking Changes

- None identified.

### Fixed

- Wrapped toolbar buttons in a container div in `ColorButtonMenu`, `LinkButtonMenu`, and `MoreOptionsButtonMenu` to fix buttons not going behind content when scrolling.

## 1.4.0 - 2026-03-22

Diff baseline: `v1.3.0`

### Breaking Changes

- None identified.

### Changed

- Hide drag handle and text/table selection menus when the editor is in read-only mode (`editable: false`).

## 1.3.0 - 2026-03-02

Diff baseline: `v1.2.0`

### Breaking Changes

- None identified.

### Added

- Added `editorOptions.extraExtensions` so consumers can append custom Tiptap extensions without replacing the built-in editor setup.
- Added a `slots` API for injecting custom React UI above or below the editor and into text/table selection menus.
- Added `TiptopEditorContext` and `useTiptopEditor()` for slotted components that need access to the current editor instance.
- Added duplicate-extension detection for `extraExtensions`, with both a console warning and a toast notification when a consumer re-registers a built-in extension name.
- Added Storybook coverage for the slot-based customization path.

### Changed

- Refactored `TiptopEditor` internals to separate default extension creation, slot rendering, and duplicate-extension warnings into dedicated editor helpers.
- Updated README documentation to cover `extraExtensions`, slots, and the editor context hook.

## 1.2.0 - 2026-03-02

Diff baseline: `v1.1.0`

### Breaking Changes

- None identified.

### Added

- Added Storybook support for the package with a dedicated `TiptopEditor` story.
- Added automated Storybook deployment to GitHub Pages.
- Added imperative editor event methods to the component ref:
  - `on`
  - `off`
  - `once`
- Added README documentation for binding to Tiptap editor events through the component ref.

### Changed

- Reorganized `src/components` into `editor`, `menus`, and `ui` groups to make future feature work easier to maintain.
- Updated Storybook preview layout so the drag handle has enough left gutter in the iframe.

### Fixed

- Fixed the `TiptopEditor` ref handle to return the actual editor instance from `getEditor()`.
- Replaced the brittle relative ProseMirror CSS import with the package import form.

### Internal

- Added release workflow support for generating GitHub Releases from `CHANGELOG.md`.
- Made the npm publish workflow idempotent for reruns when a version is already published.

## 1.1.0 - 2026-03-01

Diff baseline: `v1.0.18`

### Breaking Changes

- None identified.

### Added

- Added table support through `TableKit`, including insert, row and column actions, header toggles, split cell, and merge cells.
- Added table-specific selection controls so table actions are available from the editor UI.
- Added `disableDefaultContainer` to `editorOptions` to remove the default `Card` wrapper and editor padding.
- Added `showDragHandle` to `editorOptions` to let consumers disable the drag handle UI.
- Added documentation for built-in table, emoji, and image upload features.
- Added support for more flexible image upload response extraction via `imgUploadResponseKey`.

### Changed

- `imgUploadResponseKey` now accepts:
  - a top-level key such as `'url'`
  - a nested path such as `'data.url'`
  - a path array such as `['data', 'url']`
  - a custom resolver function
- Improved slash-command typing so `SlashCommand.configure({ suggestion })` is type-safe with the current Tiptap v3 setup.
- Updated editor styling for tables, including resize cursor behavior and selected-cell visuals.
- Updated README usage guidance and image upload setup examples.

### Fixed

- Fixed the slash-command suggestion typing mismatch in `TiptopEditor`.
- Fixed table selection controls so they appear for multi-cell selections, which allows merge actions to be triggered from the UI.
- Stopped versioning `tsconfig.app.tsbuildinfo`.

### Internal

- Added `@tiptap/extension-table` to dependencies.
