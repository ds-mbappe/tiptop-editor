# Tiptop Editor

A Notion-like rich text editor built with [Tiptap v3](https://tiptap.dev/), [HeroUI](https://www.heroui.com/), and Tailwind CSS, packaged as a plug-and-play React component.

Inspired by Tiptap's Notion-like editor template:
https://tiptap.dev/docs/ui-components/templates/notion-like-editor

[![npm version](https://img.shields.io/npm/v/tiptop-editor.svg)](https://www.npmjs.com/package/tiptop-editor)
[![CI](https://github.com/ds-mbappe/tiptop-editor/actions/workflows/ci.yml/badge.svg)](https://github.com/ds-mbappe/tiptop-editor/actions/workflows/ci.yml)
[![bundle size](https://img.shields.io/bundlephobia/minzip/tiptop-editor)](https://bundlephobia.com/package/tiptop-editor)
[![license](https://img.shields.io/npm/l/tiptop-editor)](./LICENSE)

**[Live demo (Storybook)](https://ds-mbappe.github.io/tiptop-editor/)** · [Changelog](./CHANGELOG.md) · [Contributing](./CONTRIBUTING.md)

## Features

- Tiptap v3 editor with a ready-to-use Notion-like UI
- Slash commands (`/`) for inserting blocks
- Text selection menu: bold, italic, links, text and background colors, alignment, subscript, superscript
- Drag handle on every block, with a menu to recolor, transform, duplicate, copy or delete it
- Tables with row, column, header, split, and merge actions
- Emoji suggestions triggered with `:`
- Image upload block with drag and drop, progress, and your own upload endpoint
- Inline and block comments with a bring-your-own sidebar
- Targeted content updates by block and word index, built for AI integrations
- Extension points: extra Tiptap extensions and React slots in the editor and its menus
- Follows your HeroUI theme, including dark mode
- Works with Next.js App Router (the bundle is marked `"use client"`)
- Written in TypeScript

## Compatibility

| Dependency | Supported versions |
| ---------- | ------------------ |
| React | 18, 19 |
| Tiptap (`@tiptap/core`, `@tiptap/react`, `@tiptap/pm`) | 3.x |
| HeroUI (`@heroui/react`, `@heroui/styles`) | 3.x |
| Tailwind CSS | 4.x |

## Installation

```bash
npm install tiptop-editor
```

npm 7+ installs the peer dependencies automatically. With pnpm or Yarn, or if you want explicit control, install them yourself:

```bash
npm install react react-dom @heroui/react @heroui/styles \
  @tiptap/core @tiptap/react @tiptap/pm lowlight lucide-react @floating-ui/dom
```

## Setup

### 1. Styles

Load Tailwind CSS v4 and HeroUI v3 in your CSS entry file:

```css
@import "tailwindcss";
@import "@heroui/styles";
```

These two imports are required: `tiptop-editor/dist/tiptop-editor.css` only contains the editor's own styles (about 19 KB) and relies on your app for Tailwind's base styles and HeroUI's component styles and theme variables. The editor follows your HeroUI theme, including dark mode.

No `HeroUIProvider` wrapper is needed in your app — HeroUI v3 works without a root provider.

### 2. Toasts

The editor reports image upload problems with HeroUI toasts (unsupported file type, file too large, failed or cancelled upload). Render `Toast.Provider` once near the root of your app so these messages are visible:

```tsx
import { Toast } from '@heroui/react'

export function App() {
  return (
    <>
      <YourApp />
      <Toast.Provider placement="top end" />
    </>
  )
}
```

## Basic Usage

```tsx
import { TiptopEditor } from 'tiptop-editor'
import 'tiptop-editor/dist/tiptop-editor.css'

export function Editor() {
  return (
    <TiptopEditor
      editorOptions={{
        content: '<p>I am the Tiptop Editor</p>',
        immediatelyRender: false,
      }}
    />
  )
}
```

`editorOptions` accepts the same options as `useEditor` from `@tiptap/react`, except `extensions`, which is managed internally by the package. To add your own extensions, use `editorOptions.extraExtensions`.

## Editor Ref and Events

You can access the editor instance and bind Tiptap runtime event listeners through the component ref.

```tsx
import { useEffect, useRef } from 'react'
import type { Editor } from '@tiptap/react'
import { TiptopEditor, type TiptopEditorHandle } from 'tiptop-editor'

export function EditorWithEvents() {
  const editorRef = useRef<TiptopEditorHandle>(null)

  useEffect(() => {
    const handle = editorRef.current
    const handleUpdate = ({ editor }: { editor: Editor }) => {
      console.log(editor.getHTML())
    }

    handle?.on('update', handleUpdate)
    return () => {
      handle?.off('update', handleUpdate)
    }
  }, [])

  return <TiptopEditor ref={editorRef} />
}
```

Available ref methods:

| Method | Description |
|--------|-------------|
| `getEditor()` | Returns the Tiptap `Editor` instance, or `null` before it is created |
| `on(event, callback)` | Subscribes to a Tiptap editor event (`update`, `selectionUpdate`, `focus`, …) |
| `off(event, callback?)` | Unsubscribes from an event |
| `once(event, callback)` | Subscribes to the next occurrence of an event only |
| `getDocumentMap()` | See [Targeted updates](#targeted-updates-ai-integrations) |
| `applyTargetedUpdate(update)` | See [Targeted updates](#targeted-updates-ai-integrations) |
| `applyTargetedUpdates(updates)` | See [Targeted updates](#targeted-updates-ai-integrations) |

## Extending the Editor

There are four extension points, from smallest to largest:

| Option | Use it to |
|--------|-----------|
| `editorOptions.builtInExtensions` | Configure or turn off the extensions the editor ships with |
| `editorOptions.extraExtensions` | Add your own Tiptap extensions |
| `editorOptions.slashCommands` | Add, remove or reorder entries in the `/` menu |
| `slots` | Inject your own React UI around the editor and inside its menus |

A complete example (a custom "Callout" block in the `/` menu) is in the **With Custom Extension** story of the [live demo](https://ds-mbappe.github.io/tiptop-editor/).

### Configure or turn off built-in extensions

Each key takes `false` to turn the extension off, or options passed to its `.configure()`, merged over the editor's defaults. Turning an extension off also removes its UI: its `/` commands, its "Transform into" entries and its menu buttons.

```tsx
<TiptopEditor
  editorOptions={{
    builtInExtensions: {
      table: false,
      emoji: false,
      starterKit: {
        heading: { levels: [1, 2] },     // `/heading 3` disappears
        link: { openOnClick: true },
        undoRedo: false,                 // e.g. when using collaboration
      },
      placeholder: { placeholder: 'Start typing…' },
    },
  }}
/>
```

| Key | Extension | Notes |
|-----|-----------|-------|
| `starterKit` | Tiptap `StarterKit` | Per sub-extension: `bold`, `italic`, `underline`, `strike`, `code`, `heading`, `blockquote`, `link`, `undoRedo`, `dropcursor`, `gapcursor`, `trailingNode`… Each accepts `false` or its options. |
| `lists` | `ListKit` | Bullet, ordered and task lists |
| `placeholder` | `Placeholder` | |
| `codeBlock` | `CodeBlockLowlight` | Syntax highlighting with all lowlight languages |
| `horizontalRule` | `HorizontalRule` | |
| `color` | `Color` | Text color |
| `highlight` | `Highlight` | Background color (multicolor) |
| `textAlign` | `TextAlign` | Paragraphs and headings |
| `subscript` / `superscript` | `Subscript` / `Superscript` | |
| `emoji` | `Emoji` | Suggestions triggered with `:` |
| `table` | `TableKit` | Resizable tables and the table menu |
| `image` | Image upload block | `false` only; configure uploads with `imgUploadUrl` & co |

The configuration is compared by value: passing a new object with the same content on every render does not recreate the editor.

### Add your own Tiptap extensions

```tsx
import { Extension } from '@tiptap/core'
import { TiptopEditor } from 'tiptop-editor'

const MyExtension = Extension.create({
  name: 'myExtension',
})

export function EditorWithExtraExtensions() {
  return (
    <TiptopEditor
      editorOptions={{
        immediatelyRender: false,
        extraExtensions: [MyExtension],
      }}
    />
  )
}
```

`extraExtensions` is additive. To **replace** a built-in extension, turn it off first and then add yours, for example `builtInExtensions: { codeBlock: false }` with your own code block in `extraExtensions`. The editor's menus keep working with a replacement as long as it keeps the same name and commands (e.g. a code block named `codeBlock` with `toggleCodeBlock`), which is the case for extensions built on the original Tiptap one. An extension that duplicates a built-in which is still enabled logs a console warning, because duplicate names lead to unstable behavior.

### Add commands to the `/` menu

`slashCommands` receives the built-in groups (already limited to the enabled extensions) and returns the groups to show. Add your own, remove or reorder entries:

```tsx
import { Megaphone } from 'lucide-react'
import { TiptopEditor, type SlashCommandItem } from 'tiptop-editor'

const calloutCommand: SlashCommandItem = {
  key: 'callout',
  title: 'Callout',
  icon: <Megaphone className="h-4 w-4" />,  // or a lucide icon name, e.g. 'Megaphone'
  keywords: ['note', 'tip'],                // `/note` finds it too
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setNode('callout').run()
  },
}

<TiptopEditor
  editorOptions={{
    extraExtensions: [Callout],             // your Tiptap node
    slashCommands: (groups) => [
      ...groups,
      { key: 'custom', title: 'Custom', commands: [calloutCommand] },
    ],
  }}
/>
```

- Always delete `range` first: it contains the `/query` the user typed.
- To remove an entry: `groups.map(g => ({ ...g, commands: g.commands.filter(c => c.key !== 'table') }))`. Built-in keys are `paragraph`, `heading1`–`heading3`, `bulletList`, `orderedList`, `taskList`, `blockquote`, `codeBlock`, `horizontalRule`, `imageUploader` and `table`.
- The function runs each time the menu opens, so it can depend on state; changing it never recreates the editor.
- Custom commands appear in the `/` menu only. The drag handle's "Transform into" list keeps the built-in block types.

### Add custom UI with slots

Supported slots:

- `editorTop`
- `editorBottom`
- `selectionMenuPrepend`
- `selectionMenuAppend`
- `tableMenuPrepend`
- `tableMenuAppend`
- `dragHandleDropdown`

Each slot accepts either:

- a React node
- a render function receiving `{ editor }`

```tsx
<TiptopEditor
  slots={{
    editorTop: ({ editor }) => (
      <button onClick={() => editor.chain().focus().insertContent('<p>Draft</p>').run()}>
        Insert draft
      </button>
    ),
  }}
/>
```

The `dragHandleDropdown` slot injects additional items into the block drag-handle dropdown. The slot content must be wrapped in a `<Dropdown.Section>`:

```tsx
import { Dropdown, Label } from '@heroui/react'

<TiptopEditor
  slots={{
    dragHandleDropdown: ({ editor }) => (
      <Dropdown.Section>
        <Dropdown.Item id="ai_rewrite" textValue="AI Rewrite" onPress={() => console.log('AI rewrite', editor)}>
          <Label>AI Rewrite</Label>
        </Dropdown.Item>
      </Dropdown.Section>
    ),
  }}
/>
```

### Use the editor context hook

For slotted components, you can consume the current editor instance through `useTiptopEditor()` instead of passing `editor` down manually.

```tsx
import { TiptopEditor, useTiptopEditor } from 'tiptop-editor'

function AiToolbar() {
  const editor = useTiptopEditor()

  if (!editor) {
    return null
  }

  return (
    <button onClick={() => editor.chain().focus().insertContent('<p>AI draft</p>').run()}>
      Insert draft
    </button>
  )
}

export function EditorWithSlots() {
  return (
    <TiptopEditor
      slots={{
        editorTop: <AiToolbar />,
      }}
    />
  )
}
```

## Custom Editor UI Options

`TiptopEditor` also supports a few package-specific options inside `editorOptions`:

```tsx
<TiptopEditor
  editorOptions={{
    content: '<p>Custom layout</p>',
    disableDefaultContainer: true,
    showDragHandle: false,
  }}
/>
```

- `disableDefaultContainer`
  Disables the default HeroUI `Card` wrapper and removes the editor's built-in padding. Use this when you want the editor to live inside your own container/layout.
- `showDragHandle`
  Controls whether the block drag handle is rendered. Default: `true`.
- `showCommentMenu`
  Enables the comment system (see [Comments](#comments)). Default: `false`.
- `commentMenuLabel`
  Tooltip text of the "Add comment" button shown on text selection. Default: `"Add comment"`. Same as `labels.comments.addComment`.
- `labels`
  Translate the editor's texts (see [Translating the editor](#translating-the-editor-labels)).
- `extraExtensions`, `builtInExtensions`, `slashCommands`
  See [Extending the Editor](#extending-the-editor).
- `imgUploadUrl`
  The URL of the server endpoint that receives image uploads.
- `imgUploadResponseKey`
  Locates the image URL in the server response. Accepts a top-level key, a dot-separated path, a path array, or a resolver function.
- `imgUploadHeaders`
  Custom HTTP headers sent with every image upload request (e.g. `Authorization`).

## Translating the editor (labels)

Every text the editor shows (tooltips, menus, the `/` menu, color names, the placeholder, image upload messages, toasts) comes from `editorOptions.labels`. Pass only the texts you want to change: they are merged over the English defaults, exported as `defaultLabels`.

```tsx
import { TiptopEditor, type TiptopLabels, type DeepPartial } from 'tiptop-editor'

const fr: DeepPartial<TiptopLabels> = {
  placeholder: "Écrivez quelque chose, ou tapez '/' pour les commandes.",
  selection: { bold: 'Gras', italic: 'Italique', link: 'Lien' },
  link: { placeholder: 'Saisissez un lien…', set: 'Valider', open: 'Ouvrir le lien', remove: 'Supprimer le lien' },
  colors: { text: { title: 'Couleur du texte', red: 'Texte rouge' } },
  slash: {
    noResults: 'Aucun résultat',
    groups: { typography: 'Typographie', insert: 'Insérer' },
    commands: { heading1: { title: 'Titre 1' }, table: { title: 'Tableau' } },
  },
  upload: {
    tooLarge: (sizeMb, maxMb) => `Fichier trop lourd : ${sizeMb} Mo. Taille maximale : ${maxMb} Mo.`,
  },
}

<TiptopEditor editorOptions={{ labels: fr }} />
```

Texts with values are functions (`upload.unsupportedType(type)`, `upload.tooLarge(sizeMb, maxMb)`). The `/` menu matches what the user types against the translated titles. A `slashCommands` function receives the translated groups and still has the last word. Inside your own slots, `useTiptopLabels()` returns the editor's current labels. See the `TiptopLabels` type for the full list of keys.

## Built-in Extensions

The package ships with these extensions enabled out of the box (see [Configure or turn off built-in extensions](#configure-or-turn-off-built-in-extensions)):

- `StarterKit`
- `ListKit`
- `Placeholder`
- custom slash command menu
- custom code block
- custom horizontal rule
- `TextStyle` and `Color`
- `Highlight`
- `TextAlign`
- `Subscript`
- `Superscript`
- emoji suggestions
- `TableKit`
- image uploader block and upload handler

### Tables

Type `/table` to insert a table.

Inside a table you can:

- add or remove rows
- add or remove columns
- toggle header row or header column
- split a merged cell
- merge adjacent selected cells

To merge cells, drag across adjacent cells first, then use the table controls.

### Emoji

Type `:` followed by an emoji name to open emoji suggestions.

## Targeted updates (AI integrations)

These helpers let you change precise parts of the document by **block index** and **word index**, without dealing with ProseMirror positions. A typical flow: send the document map to an AI model, let it answer with a list of updates, apply them.

They are available both on the editor ref and as standalone functions that take a Tiptap `Editor`:

```tsx
import { getDocumentMap, applyTargetedUpdate, applyTargetedUpdates } from 'tiptop-editor'

// With the ref
const map = editorRef.current?.getDocumentMap()

// Or with an Editor instance (e.g. from useTiptopEditor() in a slot)
const sameMap = getDocumentMap(editor)
```

### Reading the document

`getDocumentMap()` returns every top-level block with its text and words:

```ts
{
  nodes: [
    {
      index: 0,
      type: 'paragraph',
      text: 'Hello world',
      absFrom: 0,          // ProseMirror position of the block
      absTo: 13,
      words: [
        { index: 0, text: 'Hello', absFrom: 1, absTo: 6 },
        { index: 1, text: 'world', absFrom: 7, absTo: 12 },
      ],
      charMap: [1, 2, 3, /* … one position per character */],
    },
  ],
}
```

### Updating the document

Each update targets one block (`nodeIndex`) and, optionally, part of it:

| Target | Fields |
|--------|--------|
| A single word | `wordIndex` |
| A range of words (inclusive) | `wordRange: [start, end]` |
| A character range | `charFrom` and `charTo` (end exclusive) |
| The whole text of the block | none |

`replacement` is either a **string**, which keeps the formatting of the replaced text (a bold word stays bold), or an array of Tiptap **JSON content** to set explicit marks. An empty string deletes the target.

```tsx
// Replace one word
applyTargetedUpdate(editor, { nodeIndex: 1, wordIndex: 0, replacement: 'Bonjour' })

// Several updates in one undoable transaction
applyTargetedUpdates(editor, [
  { nodeIndex: 0, wordRange: [2, 3], replacement: 'quick brown' },
  { nodeIndex: 2, wordIndex: 0, replacement: [{ type: 'text', text: 'Important', marks: [{ type: 'bold' }] }] },
  { nodeIndex: 3, replacement: 'This whole paragraph is rewritten.' },
])
```

`applyTargetedUpdates` resolves every target against the document **before** any change is applied, so the indexes from a single `getDocumentMap()` call stay valid for the whole batch. Both functions return `false` when no target could be found.

## Image Extension

The image feature is built around an `imageUploader` block.

### How to insert an image block

- Type `/image`
- or use the slash menu and select `Image`

Once inserted, the block lets the user click to upload or drag and drop an image.

### Supported files

- `image/png`
- `image/jpeg`
- `image/jpg`
- max size: `5MB`

### Demo mode with no backend

If you do not provide upload options, the editor simulates an upload and displays the image using a local object URL. This is useful for local demos and prototypes.

```tsx
<TiptopEditor
  editorOptions={{
    content: '<p>Upload demo</p>',
  }}
/>
```

### Real upload mode

To upload files to your backend, set both `imgUploadUrl` and `imgUploadResponseKey`.

```tsx
<TiptopEditor
  editorOptions={{
    content: '<p>Upload to my API</p>',
    imgUploadUrl: '/api/upload',
    imgUploadResponseKey: 'url',
  }}
/>
```

The editor sends a `POST` request with `multipart/form-data` and the file under the `file` field.

`imgUploadResponseKey` is flexible. It supports:

- a top-level key like `'url'`
  Example:
  ```tsx
  <TiptopEditor
    editorOptions={{
      imgUploadUrl: '/api/upload',
      imgUploadResponseKey: 'url',
    }}
  />
  ```
- a nested path like `'data.url'`
  Example:
  ```tsx
  <TiptopEditor
    editorOptions={{
      imgUploadUrl: '/api/upload',
      imgUploadResponseKey: 'data.url',
    }}
  />
  ```
- a path array like `['data', 'url']`
  Example:
  ```tsx
  <TiptopEditor
    editorOptions={{
      imgUploadUrl: '/api/upload',
      imgUploadResponseKey: ['data', 'url'],
    }}
  />
  ```
- a resolver function
  Example:
  ```tsx
  <TiptopEditor
    editorOptions={{
      imgUploadUrl: '/api/upload',
      imgUploadResponseKey: (response) => {
        const asset = response.asset as { cdnUrl?: string } | undefined
        return asset?.cdnUrl
      },
    }}
  />
  ```

### Sending custom headers

Use `imgUploadHeaders` to attach custom HTTP headers to every upload request. This is the standard way to pass an authorization token or any other API header.

```tsx
<TiptopEditor
  editorOptions={{
    imgUploadUrl: '/api/upload',
    imgUploadResponseKey: 'url',
    imgUploadHeaders: {
      Authorization: 'Bearer YOUR_TOKEN',
    },
  }}
/>
```

Multiple headers are supported:

```tsx
imgUploadHeaders: {
  Authorization: 'Bearer YOUR_TOKEN',
  'X-Api-Key': 'YOUR_API_KEY',
}
```

> **Note**: The editor sends `multipart/form-data`. Do **not** include a `Content-Type` header in `imgUploadHeaders` — the browser sets it automatically with the correct boundary string.

Your server response must include the uploaded image URL at the location you describe with `imgUploadResponseKey`.

Example:

```json
{
  "data": {
    "url": "https://cdn.example.com/uploads/image-123.jpg"
  }
}
```

## Comments

The package ships a full inline and block comment system designed for **review / view mode**. Comments are stored entirely in the calling app — the package exposes hooks and callbacks so you can persist and sync with your own API.

### Comment types

| Type | What it annotates | How it looks |
|------|------------------|--------------|
| `inline` | A selected text range | Yellow underline highlight on the text |
| `node` | An entire block (paragraph, heading, …) | Left amber border on the block |

### Quick setup

Wrap the editor in `CommentsProvider`, pass `showCommentMenu: true` and `editable: false` to put the editor into view mode, then render your own comment drawer next to it.

Your drawer can live anywhere inside `CommentsProvider`, for example in a sidebar next to the editor. Use one `TiptopEditor` per `CommentsProvider`.

```tsx
import { TiptopEditor, CommentsProvider, useComments, useTiptopEditor } from 'tiptop-editor'
import { Dropdown, Label } from '@heroui/react'
import { MessageSquarePlus } from 'lucide-react'

// Optional: lets users add block-level comments from the drag-handle menu
function NodeCommentButton() {
  const editor = useTiptopEditor()
  const comments = useComments()

  if (!editor || !comments) return null

  return (
    <Dropdown.Section>
      <Dropdown.Item
        id="add_node_comment"
        textValue="Add comment"
        onPress={() => {
          comments.setPendingComment({
            id: crypto.randomUUID(),
            type: 'node',
            nodePos: editor.state.selection.from,
          })
        }}
      >
        <MessageSquarePlus size={16} />
        <Label>Add comment</Label>
      </Dropdown.Item>
    </Dropdown.Section>
  )
}

export function ReviewPage() {
  return (
    <CommentsProvider>
      <div style={{ display: 'flex' }}>
        <TiptopEditor
          editorOptions={{
            content: '<p>Document content…</p>',
            immediatelyRender: false,
            editable: false,
            showCommentMenu: true,
          }}
          slots={{
            dragHandleDropdown: <NodeCommentButton />,
          }}
        />
        {/* Your own drawer component here — see "Building a custom comment drawer" below */}
      </div>
    </CommentsProvider>
  )
}
```

> `showCommentMenu: true` registers the `CommentMark` and `NodeCommentExtension` Tiptap extensions and renders the floating "Add comment" button that appears on text selection.

### Persisting comments with your API

`CommentsProvider` accepts an `onCommentsChange` callback that fires whenever the comment list changes. Use it to sync with your backend.

```tsx
import { useState } from 'react'
import { CommentsProvider, TiptopEditor } from 'tiptop-editor'
import type { TiptopComment } from 'tiptop-editor'

export function ReviewPage() {
  const [initialComments] = useState<TiptopComment[]>([
    // Comments loaded from your API on mount
  ])

  const handleCommentsChange = async (comments: TiptopComment[]) => {
    await fetch('/api/documents/123/comments', {
      method: 'PUT',
      body: JSON.stringify(comments),
    })
  }

  return (
    <CommentsProvider
      initialComments={initialComments}
      onCommentsChange={handleCommentsChange}
    >
      <div style={{ display: 'flex' }}>
        <TiptopEditor
          editorOptions={{
            content: '<p>…</p>',
            editable: false,
            showCommentMenu: true,
            immediatelyRender: false,
          }}
        />
        {/* Your own drawer here */}
      </div>
    </CommentsProvider>
  )
}
```

`onCommentsChange` receives the full updated array after every add, resolve, reply, or delete, once per change (it is not called for `initialComments`). Debounce or batch API calls on your side as needed.

### Loading existing comments

Pass your persisted comments as `initialComments` to `CommentsProvider`. The comment marks in the editor HTML already carry a `data-comment-id` attribute, so the sidebar threads reconnect automatically as long as the IDs match.

> The editor content (HTML string with mark attributes) and the comments array are two separate things to persist. Store both and restore both — the HTML goes into `editorOptions.content`, the comments go into `initialComments`.

`createdAt` is a `Date`. After a JSON round trip it comes back as a string, so convert it when loading:

```ts
const initialComments = saved.map(c => ({
  ...c,
  createdAt: new Date(c.createdAt),
  replies: c.replies.map(r => ({ ...r, createdAt: new Date(r.createdAt) })),
}))
```

### Reading comment state programmatically

Use `useComments()` anywhere inside `CommentsProvider` to read or mutate the comment state directly.

```tsx
import { useComments } from 'tiptop-editor'

function CommentCount() {
  const comments = useComments()
  if (!comments) return null

  const open = comments.comments.filter(c => !c.resolved).length
  return <span>{open} open comment{open !== 1 ? 's' : ''}</span>
}
```

Available values and actions from `useComments()`:

| Name | Type | Description |
|------|------|-------------|
| `comments` | `TiptopComment[]` | All comments (open and resolved) |
| `activeCommentId` | `string \| null` | ID of the currently focused comment |
| `pendingComment` | `PendingComment \| null` | Comment being drafted (not yet submitted) |
| `addComment` | `(id, type, content, author?) => void` | Finalize a pending comment |
| `removeComment` | `(id) => void` | Delete a comment from the context (use `useCommentActions().remove` to also strip the editor mark) |
| `resolveComment` | `(id) => void` | Mark as resolved in the context (use `useCommentActions().resolve` to also strip the editor mark) |
| `replyToComment` | `(commentId, content, author?) => void` | Append a reply |
| `setActiveCommentId` | `(id \| null) => void` | Highlight a comment thread |
| `setPendingComment` | `(PendingComment \| null) => void` | Open the new-comment form |
| `getComment` | `(id) => TiptopComment \| undefined` | Look up a single comment |

### Building a custom comment drawer

The package does not ship a styled sidebar — you build your own. The only non-obvious part is that resolving or deleting a comment requires two coordinated steps: removing the mark from the editor **and** updating the context. The `useCommentActions` hook handles both so you don't have to. It works anywhere inside `CommentsProvider`, including outside the editor as below.

```tsx
import {
  TiptopEditor,
  CommentsProvider,
  useComments,
  useCommentActions,
} from 'tiptop-editor'

function MyCommentDrawer() {
  const ctx = useComments()
  const { submit, resolve, remove } = useCommentActions()

  if (!ctx) return null
  const { comments, pendingComment, activeCommentId, setActiveCommentId } = ctx

  return (
    <aside>
      {/* New comment form — shown when the user clicks "Add comment" */}
      {pendingComment && (
        <form onSubmit={e => {
          e.preventDefault()
          const text = new FormData(e.currentTarget).get('comment') as string
          submit(pendingComment, text)
        }}>
          <textarea name="comment" placeholder="Add a comment…" autoFocus />
          <button type="submit">Save</button>
          <button type="button" onClick={() => ctx.setPendingComment(null)}>Cancel</button>
        </form>
      )}

      {/* Comment threads */}
      {comments.map(comment => (
        <div
          key={comment.id}
          data-active={activeCommentId === comment.id || undefined}
          onClick={() => setActiveCommentId(comment.id)}
        >
          <p>{comment.content}</p>
          <button onClick={e => { e.stopPropagation(); resolve(comment.id) }}>Resolve</button>
          <button onClick={e => { e.stopPropagation(); remove(comment.id) }}>Delete</button>
        </div>
      ))}
    </aside>
  )
}

export function ReviewPage() {
  return (
    <CommentsProvider onCommentsChange={comments => saveToApi(comments) /* your own API call */}>
      <div style={{ display: 'flex' }}>
        <TiptopEditor editorOptions={{ editable: false, showCommentMenu: true, immediatelyRender: false }} />
        <MyCommentDrawer />
      </div>
    </CommentsProvider>
  )
}
```

`useCommentActions` provides three methods:

| Method | Description |
|--------|-------------|
| `submit(pending, content, author?)` | Applies the pending comment to the editor (adds the mark/attribute) and registers it in the context |
| `resolve(commentId)` | Removes the mark/attribute from the editor and marks the comment as resolved |
| `remove(commentId)` | Removes the mark/attribute from the editor and deletes the comment from the context |

## Notes

- **SSR / Next.js:** keep `immediatelyRender: false` to avoid hydration mismatches. The bundle is marked `"use client"`, so `TiptopEditor` can be imported directly from a Server Component page in the App Router.
- The package manages the built-in editor extensions internally. Use `editorOptions.extraExtensions` to append your own feature extensions.

## Contributing

Contributions are welcome! Please read the [contributing guide](./CONTRIBUTING.md) to get started, and note that this project follows a [Code of Conduct](./CODE_OF_CONDUCT.md).

- 🐛 Found a bug? [Open an issue](https://github.com/ds-mbappe/tiptop-editor/issues/new/choose)
- 💬 Have a question or an idea? [Start a discussion](https://github.com/ds-mbappe/tiptop-editor/discussions)
- 🔒 Found a security issue? See the [security policy](./SECURITY.md)

## License

[MIT](./LICENSE) © Daniel Stéphane MBAPPE
