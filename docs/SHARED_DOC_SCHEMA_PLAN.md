# One document format for web (Tiptap) and React Native (native editor)

**Goal.** MultiMagic web keeps editing pages and notes with tiptop-editor (Tiptap v3). MultiMagic mobile gets its **own native editor (not Tiptap, no WebView)** that reads and writes **exactly the same JSON**. A note edited on the phone must open on the web unchanged, and the reverse.

**Who uses this today:**
- `multi_magic` web, tiptop-editor **2.3.1**: `app/javascript/pages/notes/components/NoteEditor.tsx` and `pages/page_app/components/PageEditor.tsx`.
- Storage is Tiptap JSON in a `jsonb content` column. There is no Yjs/real-time collaboration in use, so plain JSON is the contract.

**History worth knowing.** Upstream shipped a React Native WebView bundle and removed it in 3.0.0 (commit 1d326c1, June 2026); its own mobile app moved to @10play/tentap-editor. That's option A, below, kept as the fallback.

## 1. The contract: a pure, platform-free schema package

A new entry point `tiptop-editor/schema` (or a separate package `@multimagic/doc-schema`) with **no React, no DOM, no Tiptap runtime**. It runs in Node, the browser and Hermes. It holds:

1. **Node types**, generated from today's `createDefaultExtensions()` and never hand-guessed:
   - from StarterKit: doc, paragraph, text, heading 1–3, blockquote, hardBreak;
   - from ListKit: bulletList, orderedList, listItem, taskList, taskItem;
   - our own: codeBlock (with language), horizontalRule, table/tableRow/tableHeader/tableCell (TableKit), image/`imageUploader`, emoji, `nodeComment`.
2. **Mark types:** bold, italic, strike, underline, code, link (href and target), textStyle with color, highlight (multicolor), subscript, superscript, `comment`.
3. **Attributes** per type, with their defaults (textAlign on paragraph and heading; heading level; list start; taskItem checked; codeBlock language; image src/alt/width; link href).
4. **`validate(doc)`:** reports unknown types and attributes. It reports them and never deletes them.
5. **`normalize(doc)`:** applies the same defaults Tiptap applies when it loads a document. That makes a round-trip stable: the web's `editor.getJSON()` on a mobile-written doc equals the doc.
6. **Fixtures:** a corpus of real documents (anonymised exports from MultiMagic notes and pages, plus synthetic edge cases).

**How we prove the schema matches the web:** a test builds the Tiptap schema from `createDefaultExtensions()` and compares every node and mark name, its attributes and their defaults with the pure package. If someone adds an extension on the web and forgets the shared schema, CI goes red.

## 2. The mobile editor (in multi_magic_mobile, consuming the schema)

- **Block model:** each top-level node is one block in a FlatList (Notion-style). Text blocks use a native TextInput with inline marks.
- **Supported for editing, phase 1:**
  - paragraph and headings;
  - bullet, ordered and task lists, with indent and outdent;
  - blockquote, horizontal rule;
  - images (upload through the same endpoint);
  - bold, italic, underline, strike, code, link, color, highlight;
  - text alignment.
- **Read-only in phase 1, preserved byte for byte:** tables, code blocks with syntax highlighting, comments, sub/superscript, and anything unknown. These show as a rendered card with "Edit on web", and the JSON passes through untouched.
- **Golden rule: never drop what you don't understand.** Every unknown node, mark or attribute rides along unchanged.

## 3. Tests: what "deep" means here

| Layer | Test |
|---|---|
| Schema parity | The Tiptap schema built from createDefaultExtensions() equals the pure schema (names, attributes, defaults). |
| Round-trip, web | For every fixture: load into a headless Tiptap Editor (jsdom), take getJSON(), and normalize(fixture) must equal it. |
| Round-trip, mobile | For every fixture: mobile parse → serialize must deep-equal the input, read-only blocks included. |
| Cross edit | The mobile model applies an edit (type text, toggle bold, check a task, reorder a block); the web Tiptap loads the result. It must be valid, with no content lost and getJSON() stable. The reverse direction too. |
| Unknown content | A fixture with an invented node and mark survives a mobile edit unchanged. |
| Old content | Docs written by tiptop 2.3.1, the version in production, load in 3.x and in mobile. |
| Property-based | Random valid docs (fast-check) round-trip on both sides. |
| Device QA | The Notes app on a phone (Maestro): edit on mobile, open on web, screenshots side by side. |
| No regression on web | The MultiMagic web editor e2e/specs stay green on the new tiptop version before any bump. |

## 4. Safety for production

- **Web stays on 2.3.1** until the 3.x bump passes its own QA. The schema package must accept 2.3.1 documents.
- **The server validates on save:** the Rails API runs the same validation on save (or the mobile sends `schema_version`). An invalid doc is refused with a clear error and never stored half-broken.
- **No migration of existing content.** The schema describes what already exists.

## 5. Phases

1. **This branch:** the pure schema, the parity test, the fixtures and the web round-trip tests. The web editor keeps its behaviour.
2. In multi_magic_mobile: the **Notes app** read view on the shared renderer, then the editor, phase 1 blocks first.
3. Read-only blocks become editable one at a time, each with its own cross-edit tests.

**Fallback (option A):** if the native editor misses the bar, TenTap (Tiptap inside a WebView) gives 100 % format parity for about 1–2 weeks of work. We keep that door open.

## 6. Consumers in MultiMagic (read 2026-11-12)

**The big finding: MultiMagic stores HTML, not Tiptap JSON.**
- Notes: `note_app_notes.description` is a text column holding `editor.getHTML()` (NoteEditor `onUpdate` → `getHTML()`).
- Pages: `page_app_nodes.content` is jsonb, but every row in the dev DB is `{ "html": "<p>…</p>" }` (PageEditor → `updateContentMut.mutate({ content: { html } })`).
- So the mobile editor's real contract is: **JSON in the schema → HTML that tiptop's parseHTML turns back into the same JSON**. The JSON schema still holds (it's what the editor builds after parsing), but phase 1 needs an HTML round-trip test as well as the JSON one (see Handoff).

| Consumer | What it assumes | Test idea |
|---|---|---|
| `NoteEditor.tsx`, `PageEditor.tsx` (web, tiptop 2.3.1) | `content` is an HTML string; `showCommentMenu` is not set, so **no comment mark and no `commentId`** (use the default profile, not `{ comments: true }`). | Fixture → getHTML → setContent → getJSON equals normalize(fixture). |
| `components/ui/RichTextEditor.tsx` | Plain `StarterKit` (no tables, task lists, colors…), stores HTML. Used for Flow cards, contacts and dynamic fields, **not** for notes or pages. | Out of scope; do not reuse its output as note content. |
| `Ai::TextExtractor.note_text` | Strips HTML from `description` (Nokogiri, block tags → newlines). Fine for HTML. | Ruby spec: every fixture's HTML → non-empty, correct text. |
| `Ai::TextExtractor.node_text` | `content.is_a?(Hash)` → `tiptap_to_text(content)`. With `{ html: … }` there is no `type`/`content` key, so it returns `''`: **page bodies are not indexed for search/AI** (inferred from the code, not yet run). | Ruby spec: node with `{html: "<p>word</p>"}` → text contains "word" (expected red today). |
| `PageApp::ExportService` + `PathBuilder#extract_tiptap_text` | Walks Tiptap JSON. With `{ html: … }` it yields `''`: **exported page .txt files are empty** (inferred from the code). | Ruby spec: export a page with `{html}` content, the .txt is non-empty. |
| `PageApp::ImportService` | Copies `attrs['content']` from the export manifest unchanged (so `{ html }` in, `{ html }` out). | Fixture: manifest node with `{ html }` imports byte-for-byte. |
| `Ai::Actions::CreateNotes`, `Ai::Records` note `description` write, `RememberThis` (appends `<p>dated</p>`), `MemoryReview` (string `sub` on the HTML) | Write HTML built by `Ai::MarkdownToHtml`: `<h1-6>`, `<p>`, `<ul|ol><li><p>`, `<blockquote><p>`, `<pre><code>`, `<hr>`, `<strong> <em> <code> <s> <a href>`. `h4–h6` are outside the schema (levels 1–3): the web parses them as paragraphs. | Fixtures from MarkdownToHtml output (TODO) must parse to schema-valid JSON. |
| `Search::Sources.plain` | Regex tag strip of the HTML. | Covered by the text_extractor spec idea. |
| multi_magic_mobile `app/pages/view.tsx` | Renders `node.html` read-only in a WebView. | Device QA. |

## 7. HANDOFF (2026-11-12, phase 1 partly done)

**Done, on `feat/shared-doc-schema` (not pushed, no remote):**
- `a3589a4` vitest + jsdom + fast-check as dev deps, `npm test`, `vitest.config.ts` (2 forks max).
- `9d74140` `src/schema/` (pure: spec, content-expression matcher, `validate`, `normalize`, types). 15 unit tests, run in the Node environment (no DOM). Red first: the tests failed on a missing module before the code existed.
- `da9906b` parity test: the pure schema equals `getSchema(createDefaultExtensions())`, with and without the comment extensions (names, order, attrs, defaults, content, groups). Proven red by planting a `callout` node in createDefaultExtensions, green after removing it.
- Total: 17 tests, all green (Node 22: `PATH=~/.nvm/versions/node/v22.19.0/bin:$PATH npm test`; Node 18 is too old for vite 7).

**Next:**
1. `tiptop-editor/schema` build entry: `package.json` `exports["./schema"]` + a separate `vite.schema.config.ts` (lib entry `src/schema/index.ts`, out `dist/schema`), appended to `npm run build`. Don't run the main build blindly: `vite.config.ts` has `visualizer({ open: true })`, which opens a browser.
2. A test that `src/schema/*.ts` (non-test) only imports relative files.
3. Fixtures in `src/schema/__fixtures__/`: synthetic (every node and mark), unknown node/mark, 2.3.1-shaped, server-written (MarkdownToHtml output: run the Ruby class with plain `ruby -rerb`), import-manifest `{ html }`, and anonymised real notes.
4. Round-trip tests, both: JSON (`setContent(fixture)` → `getJSON()` = `normalize(fixture)`) and **HTML** (`getHTML()` → `setContent(html)` → `getJSON()` unchanged), since HTML is what's stored.
5. fast-check property tests (random valid docs round-trip).

**Findings so far:**
- **2.3.1 vs 3.x:** no schema difference. Schema-defining extensions are unchanged between tag `v2.3.1` and HEAD (git diff), and the stock schema built from MultiMagic's Tiptap 3.22.5 equals the one from this repo's 3.33.1 (measured). The 2.3.1 dist bundles its own TableKit, with the same attrs (incl. cell `align`).
- **There is no `image` node.** Images are `imageUploader` (`src`, `id`, `progress`, `failed`, `uploading` default **true**, `selectMedia` default **true**, `errorMessage`, `name`, `size`); no alt or width. Mobile must write `uploading: false, selectMedia: false` or the web shows an upload placeholder.
- **Unknown node or mark in JSON = the web wipes the whole document** (Tiptap `createNodeFromContent` catches the error, logs a warning, returns an empty doc). Unknown attributes are dropped silently. Same for an empty text node. So "preserve unknowns" is a mobile-side rule only; never send them to the web.
- Real dev-DB notes (761 notes, read-only export of `multi_magic_development`, kept outside the repo, nothing committed) contain **legacy HTML from MultiMagic's first editor** that the current schema cannot hold: `div[data-type=draggable-item]` wrappers (1481), `<img data-width data-align>` (39, there's no parse rule for a bare `<img>`, so these images most likely vanish when such a note is opened in tiptop: to measure), YouTube iframes (4), `h4–h6`, plus 25 task items, 51 tables, `mark[data-color]`, colored spans, `code.language-*`. Pages: 9 rows, all simple `{ html }`.
- Defaults that matter for mobile writers: link `target: "_blank"`, `rel: "noopener noreferrer nofollow"`; heading levels 1–3 only (others render as `<h1>`); textAlign only on paragraph and heading.

**Node and mark list the mobile editor must support (default profile):**
- Nodes: doc, paragraph, text, hardBreak, heading (1–3), blockquote, bulletList, orderedList (start, type), listItem, taskList, taskItem (checked), horizontalRule, codeBlock (language), emoji (name), table, tableRow, tableHeader, tableCell (colspan, rowspan, colwidth, align), imageUploader.
- Marks, in rank order: link, textStyle (color), bold, code, italic, strike, underline, highlight (color), subscript, superscript. Comments profile adds the `comment` mark and `commentId` on paragraph, heading, blockquote, bulletList, orderedList, taskList, codeBlock.

## 8. Decision: how mobile reads and writes the stored HTML (notes-editor, 2026-11-12)

**Recommendation: a pure TypeScript HTML codec inside `tiptop-editor/schema`, proven against the real tiptop editor in this repo's tests. No server conversion.**

- `fromHTML(html) → doc`: a small tokenizer plus a parser that follows tiptop's parseHTML rules (and ProseMirror's whitespace and wrapping rules). No DOM, so it runs in Hermes.
- `toHTML(doc) → html`: the same markup tiptop's `getHTML()` writes (attribute order included), so a note saved from mobile without changes keeps the same bytes.
- Mobile works on the JSON model in between. The stored format stays HTML; nothing changes on the web or the server.

**Why not "the server sends JSON":** the server is Ruby and cannot run tiptop's parser. It would need a third implementation (a Ruby port) that nobody can test against the real editor. The pure TS codec is tested against the real editor here, on every fixture and on random documents (fast-check).

**The contract, as tests (the oracle is a headless tiptop Editor in jsdom, the same extensions as the web):**
1. `toHTML(doc)` equals `editor.getHTML()` after `setContent(doc)` (bytes), for every schema-valid doc that contains no emoji (getHTML writes an emoji differently per platform; the JSON still matches).
2. `fromHTML(html)` equals `getJSON()` after `setContent(html)`, for every fixture: canonical tiptop HTML, server-written HTML (`Ai::MarkdownToHtml`), 2.3.1 output and the legacy shapes of the first editor.
3. No edit means no change on the web: `webLoad(toHTML(fromHTML(h)))` equals `webLoad(h)`.
4. Mobile edit: the web loads the result as the same doc plus exactly that edit.

**What the web would lose, mobile keeps.** Some legacy HTML has no rule in tiptop: `<img data-width>`, YouTube `<iframe>`, `h4–h6`. The web drops it, or flattens it to a paragraph, the next time someone saves the note there. The mobile parser turns each such element into a mobile-only `rawBlock` / `rawInline` node holding its original HTML. Mobile shows it as a "view on web" card and writes it back **byte for byte at the same place**. So the web reads exactly what it read before, and a mobile save never loses more than leaving the note untouched. Mobile never emits any other node or mark outside the schema (one would blank the whole doc on the web, see §7).

**Mark exclusions matter.** `code` excludes every other mark. A JSON doc can hold code+bold, but the web drops the bold as soon as it goes through HTML (measured). The schema must carry `excludes`, and the mobile editor must not create such pairs.

**Shipping the schema to mobile.** There is no writable remote yet, and a `file:../tiptop-editor` dependency breaks EAS builds. Mobile vendors the TS source of `src/schema/` (relative imports only, a test enforces it) into `src/vendor/tiptop-schema/`. A `SOURCE.md` there records the tiptop commit and a sha256 of each file. Once `Hama99o/tiptop-editor` exists, this switches to a git dependency on `tiptop-editor/schema`.

## 9. Native editing engine: evaluation (notes-editor, 2026-11-12)

Read from the npm tarballs and the GitHub repos; no device run yet. The app runs Expo 57, RN 0.86.3, New Architecture, 4 Android ABIs.

| | A. react-native-enriched-html 1.2.0 | B. @apollohg/react-native-rich-text-editor 2.2.3 | C. Our own blocks |
|---|---|---|---|
| Note | Software Mansion | The successor of `@apollohg/react-native-prose-editor`, renamed after 1.0.3 (same repo) | — |
| Licence, team | MIT; 25 contributors, 564 commits, release 2026-10-28 | Apache-2.0; **1 real contributor** (947 of 948 commits); repo created 2026-03; breaking changes every few weeks | ours |
| Fits our app | RN ≥ 0.82, New Arch only | Expo module + config plugin; its devDeps are Expo 57 / RN 0.86.2; prebuilt Rust `.so` and xcframework, so no Rust on EAS | yes |
| Document model | flat: one attributed string per input | tree, ProseMirror-like; schema declared in JS; Tiptap preset with our node names | our tree (the codec) |
| Unknown HTML | **dropped** (TagSoup / gumbo allow-list) | kept as opaque nodes; block atoms rendered by our own React component | kept (raw cards) |
| Losses against our schema | nested lists, `ol start/type`, sub/sup, highlight color, code `language`, hr, tables, imageUploader attrs, quote holding lists | justify align; highlight/sub/sup are stored but **not drawn in the editor**; inline emoji | none |
| Undo | no API | yes, in the Rust core | build it |
| Android size | under 1 MB (estimate) | arm64 .so 8.1 MB (3.5 MB gz); universal APK with 4 ABIs about +33 MB | 0 |

**Verdict.**
- **A is out** as the engine. It loses too much of the schema, and any table, rule or raw card would have to split the note into several inputs. That cross-input selection and merging is the hard part of C anyway.
- **B is the only engine whose tree and names match ours.** It brings undo, tasks, nested lists, tables and atoms for our cards. Our codec stays the guarantee by talking JSON (not HTML) to it: tiptop's exact HTML is not B's.
  - Risks: a bus factor of one, fast churn, about +3.5 MB per ABI, highlight/sub/sup not drawn while editing.
  - If we choose B: pin the exact version, build release for arm64 and v7a only, and add a codec ↔ B JSON round-trip test in the mobile repo.
- **C stays the fallback architecture.** The block model is the phase-3 design in any case: one block per top-level node, with read-only cards. Under C, each text block is a TextInput with mark spans, and we write undo, selection and IME handling ourselves.

**Next step: a device spike of B, approved by the supervisor first (emulator time).** The checklist:
1. ~20 real notes round-trip, tiptop HTML → codec → JSON → B → JSON → codec → HTML, diffed against the original.
2. IME: Gboard swipe, Samsung keyboard, iOS dictation, Pashto RTL.
3. A long note: typing and scrolling speed.
4. An atom card inside a list and inside a table.
5. The APK/AAB size, measured.
6. Whether highlight can be drawn (a `mark` tag, or textStyle with a background colour).

If B fails 1 or 2, we go with C.

**What we build in every case:** the slash / insert menu, the raw-HTML "view on web" cards, the image upload (`POST /api/v1/images` → imageUploader with `uploading: false, selectMedia: false`), the local draft, and the codec glue.

## 10. Phase 1 status (notes-editor, 2026-11-12, evening)

**Built in `src/schema/`, with no React, DOM or Tiptap runtime (`purity.test.ts`); depends only on `prosemirror-model`:**
- `toHTML(doc)`: writes what the web's `getHTML()` writes. Styles are kept as browsers keep them.
- `fromHTML(html)`: parses stored HTML with ProseMirror's own DOMParser, running on a pure DOM (`html/dom.ts`) with the web's parse rules (`html/rules.ts`).
- `preserveUnknown`: legacy `<img>`/`<iframe>`/… become mobile-only `rawBlock`/`rawInline` nodes that keep their exact source.
- `fromHTMLWithSource` + `toHTML({ source })`: unedited top-level blocks are written back byte for byte, and an edit rewrites only the blocks it touched.
- A flavour option covers the two measured Tiptap differences: `'3.22'` (MultiMagic web today, the default) and `'3.33'` (after a tiptop 3.x bump). One is table cell spans, the other is how a highlight colour is parsed.

**Oracle tests.** Each runs on two stacks: this repo's Tiptap 3.33.1 and MultiMagic's production Tiptap 3.22.5, the latter through a vitest alias, with a stack test proving the versions.
- Synthetic documents: valid against the schema, byte-equal to `getHTML()`, and loaded by the web as its own HTML.
- 22 HTML fixtures (legacy, server-written, 2.3.1 output, pasted styles, whitespace, CRLF): equal to the web parse.
- The source map: no edit gives the same bytes; edits, deletions, insertions and moves behave as expected.
- Raw nodes: the web reads the result exactly as it read the original.

**Real corpus.** All 770 stored dev notes and pages, kept outside the repo (`SCHEMA_CORPUS_DIR`), on the production stack:
- the pure DOM equals the browser DOM for 770 of 770;
- `fromHTML` equals the web parse for 770 of 770;
- with the source map, no edit gives the same bytes for all 613 notes without CRLF.

Update (4e7d2c9): after the CRLF fix, the full corpus run is 770 of 770 on every check: same bytes with no edit, an edit on every document, and the round trip. The property tests (150 runs × 5 properties) pass on both stacks.

**Still to run:** the corpus on the "next" stack (3.33), and the schema build (`npm run build:schema`).

**Shipping to mobile:** `scripts/vendor-schema.mjs <dest>` copies the source along with a `SOURCE.md` of sha256 hashes. The mobile repo checks those hashes in a Jest test.

## 11. Engine spike B: protocol and pass bar (notes-editor, 2026-11-12, night)

The owner delegated the B/C checkpoint to the supervisor, who delegated the call to this session on evidence. The decision and its numbers go at the end of this section.

**Setup.**
- Throwaway branch `spike/engine-b` in a new worktree of multi_magic_mobile from `feat/notes-app`, with its own `npm ci`. It is never merged.
- `@apollohg/react-native-rich-text-editor` pinned to exactly `2.2.3` (no caret).
- One headless Android emulator (android-35, google_apis_playstore, so Gboard is there), `-memory 1536`, under the 4 GB watchdog. A dev build of the spike app, plus one release build for the size.
- Before any verdict, grep the served bundle for a spike-only string.

**Measures and pass bar.** B must pass 1–3; 4–7 are recorded, and a fail there is a cost, not a veto.

| # | Measure | How | Pass |
|---|---|---|---|
| 1 | Content | 20 real dev notes, chosen to cover every node and mark: nested lists, tasks, tables, code, highlight, colours, links, emoji, RTL, legacy img/iframe, h4–h6, CRLF. The path is HTML → `fromHTML` → JSON → B `setContent` → B JSON → `validate` + `toHTML`. The result is compared off-device with the tiptop oracle on the web-prod stack. | 20 of 20: the web loads the result as the same document, except for differences the codec already normalises identically. Raw nodes survive byte for byte. |
| 2 | Typing and IME | On the emulator with Gboard: type, autocorrect, compose, delete across marks and across blocks, Return in a list, Backspace at a block start, a task toggle. Pashto text via the Gboard Pashto layout, or pasted if the layout cannot be installed headless. | Text goes in, out and back exactly. The caret never jumps. No crash. |
| 3 | RTL | A Pashto paragraph inside an English note, a Pashto list. | The block reads right-to-left, markers sit on the right, and the caret moves in logical order. |
| 4 | Long note | 300 blocks: typing latency (timestamps logged over 200 keystrokes), scroll. | Usable. Recorded in ms. |
| 5 | Atoms | A raw card inside a list item and inside a table cell. | Drawn by our component, kept on save. |
| 6 | Size | Release APK for arm64-v8a, with B vs without. | Recorded in MB. |
| 7 | Forkability | Licence, and whether the Rust core rebuilds from source here (`cargo` is not installed on this box: time-boxed to 30 min). | Recorded. |

Also recorded: whether highlight, sub and sup are drawn while editing.

**Cannot be measured on this box:** iOS dictation, the Samsung keyboard, Gboard swipe by a real finger. These are listed as open risks whatever the verdict, and they are checked on the owner's phone before any release.

**Rule.**
- B, if it passes 1–3 with acceptable 4–6.
- Otherwise C, our own blocks.

The phase 3 document model (`src/screens/notes/editor/model.ts`) is written first either way. It is pure, and it is the oracle for the editor's operations.

### Device run (2026-11-12, night, `qa_phone3`, Android 15 x86_64, RN 0.86.3, B pinned 2.2.3)

The spike lives in the throwaway branch `spike/engine-b` (worktree `mm-spike-b`) and is never merged.
- Our schema is declared to B under the same names (`src/spike/schemaB.ts`). Tables use `withTablesSchema({ preset: 'tiptap' })`.
- Each note goes stored HTML → `fromHTML` → JSON → B `localJson` → `getContentJson`. Every result is POSTed to a host collector and judged off-device by the production oracle (Tiptap 3.22.5): `webLoad(toHTML(out))` must equal `webLoad(toHTML(in))`.

| # | Measure | Result |
|---|---|---|
| 1 | Content: 23 notes (20 real, 3 synthetic) | **23 of 23 equal for the web**, the 914 KB note included. **19 of 19 raw blocks byte-equal.** Two glue rules were needed, found on the device (the first run was 18 of 23). (a) B refuses a JSON or schema with repeated object references, and the codec shares mark objects, so a deep copy goes in. (b) B validates a mark named `textStyle`: it refuses `var(--x)` (a real stored colour, note 01), and it rewrites `rgb(0, 0, 255)` to `#0000ffff` (3 notes changed for the web). Under another name (`fgColor`, renamed in the glue) the colour is opaque and kept. Otherwise B only drops attributes that sit at their default, which the web fills back identically. |
| 2 | Typing and IME | **Real Gboard taps: correct.** Text, auto-capitalisation, Return in a list (new item), Return on an empty item (leaves the list, splitting it in the middle), on our schema in RTL and LTR. **Key-event path (`adb input`, the same path as a hardware keyboard): broken in lists.** After Return in a list item, the next characters land in a new block and one character is lost. This reproduces with B's own `tiptapCompatibleSchema`, so it is B's bug, not our glue. In plain paragraphs the same path is correct. Not measurable here: the Gboard Pashto layout (not installable headless), Samsung keyboard, iOS dictation. |
| 3 | RTL | **Correct.** Pashto blocks align right, bullets and numbers sit on the right, and nested RTL lists work. |
| 4 | Long note (914 KB, mostly base64 images in raw blocks) | Opens in about 2.1 s (about 0.1 s for a small note). Typing 48 characters, on this emulator under CPU load: frame p50 81 ms, p90 150 ms, against 32 / 32 ms on a small note. That is about 3× slower; usable, but sluggish. |
| 5 | Atoms | Raw blocks show as B's default chip and are kept on save. A custom React atom component is available (`atoms` prop), not wired in the spike. The real notes have no raw node inside a list or a table, so that case was not measured. |
| 6 | Size | `libeditor_core.so`: arm64 8.1 MB (3.5 MB gzipped), armeabi-v7a 5.7 MB, x86_64 9.7 MB, plus 0.5 MB codegen. A store download per ABI grows by about 3.5 MB. |
| 7 | Forkability | Apache-2.0. The npm tarball ships only prebuilt `.so` files, but GitHub has the full Rust core: tag `2.2.3`, `Cargo.lock`, pinned Rust 1.95, build scripts, fuzz and proptest. Not rebuilt here (no cargo on the box). Bus factor 1, 44 stars, created 2026-03. Issues are closed within days. |

Also seen:
- Highlight is stored, but not drawn while editing (note 06).
- A code block is editable in B. Our rule is read-only, so the glue must make it an atom.
- 8 m 40 s for a capped debug build (x86_64 only).

### Decision (notes-editor, on delegation from the supervisor, 2026-11-12): **B**, with conditions

B clears the bar:
- no content loss on the real notes (23 of 23 for the web, raw blocks byte-equal);
- Gboard typing usable;
- RTL correct;
- acceptable size (+3.5 MB per ABI).

C would cost us undo, selection and IME, the hardest part, for a gain mainly on the long note.

Conditions for phase 3:
1. **The codec stays the guarantee.** Every save is `fromB` → `validate` → `toHTML({ source })`, so untouched blocks keep their bytes. If B refuses a document (`NativeEditorDocumentError`), the note opens in the read view with "edit on the web". It is never saved half-loaded.
2. **The glue, with its own Jest tests:** deep copy in; `textStyle` ⇄ `fgColor`; `codeBlock` and `table` as read-only atoms (our `RawBlockCard`); `imageUploader` as an atom.
3. **Hardware keyboards:** the list Return bug is reported upstream with the repro above. That is an outward step: the text is ready, filing waits for the owner's "oui". Until it is fixed, the tablet Notes editor is tested with a hardware keyboard before release.
4. **Pin exactly 2.2.3,** arm64-v8a and armeabi-v7a only in release builds. Upgrades go behind the 23-note oracle run.
5. **Highlight while editing:** draw it with our own atom/mark rendering if B allows, otherwise list it in the parity table as "shown in read view only".
6. **Long notes:** measure again on a real phone. If it is sluggish there too, notes over a size limit open read-only with "edit on the web".
7. **Still open, checked on the owner's phone before any release:** the Pashto IME, the Samsung keyboard, and iOS dictation.
