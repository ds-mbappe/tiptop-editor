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
