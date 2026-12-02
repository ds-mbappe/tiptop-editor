import type { Extensions, JSONContent } from "@tiptap/core"
import type { Editor, EditorContentProps, Range, UseEditorOptions } from "@tiptap/react"
import type { icons } from "lucide-react"
import type { ReactElement } from "react"
import type { StarterKitOptions } from "@tiptap/starter-kit"
import type { ListKitOptions } from "@tiptap/extension-list"
import type { PlaceholderOptions } from "@tiptap/extensions"
import type { CodeBlockLowlightOptions } from "@tiptap/extension-code-block-lowlight"
import type { HorizontalRuleOptions } from "@tiptap/extension-horizontal-rule"
import type { HighlightOptions } from "@tiptap/extension-highlight"
import type { TextAlignOptions } from "@tiptap/extension-text-align"
import type { SubscriptExtensionOptions } from "@tiptap/extension-subscript"
import type { SuperscriptExtensionOptions } from "@tiptap/extension-superscript"
import type { EmojiOptions } from "@tiptap/extension-emoji"
import type { TableKitOptions } from "@tiptap/extension-table"
import type { ColorOptions } from "@tiptap/extension-text-style"

/** Name of a [lucide](https://lucide.dev/icons) icon, e.g. `'Heading1'`. */
export type LucideIconName = keyof typeof icons

/** A lucide icon name, or any React element (e.g. `<MyIcon />`). */
export type TiptopIcon = LucideIconName | ReactElement

/**
 * StarterKit options managed by their own `builtInExtensions` key
 * (`lists`, `codeBlock`, `horizontalRule`) and therefore not accepted under `starterKit`.
 */
type ManagedStarterKitKeys = 'bulletList' | 'orderedList' | 'listItem' | 'listKeymap' | 'codeBlock' | 'horizontalRule'

/**
 * Configure or disable the extensions the editor ships with.
 * Each key accepts `false` (disable the extension **and** the UI that goes with it)
 * or options passed to the extension's `.configure()`, merged over the editor's defaults.
 */
export interface TiptopBuiltInExtensions {
  /**
   * StarterKit sub-extensions: `bold`, `italic`, `underline`, `strike`, `code`, `heading`,
   * `blockquote`, `link`, `undoRedo`, `dropcursor`, `gapcursor`, `trailingNode`… each accepts
   * `false` or its options. Lists, code block and horizontal rule have their own keys.
   * @example { heading: { levels: [1, 2] }, link: { openOnClick: true }, undoRedo: false }
   */
  starterKit?: Partial<Omit<StarterKitOptions, ManagedStarterKitKeys>>
  /** Bullet, ordered and task lists (`ListKit`). */
  lists?: false | Partial<ListKitOptions>
  /** Empty-editor placeholder. @example { placeholder: 'Start typing…' } */
  placeholder?: false | Partial<PlaceholderOptions>
  /** Code block with syntax highlighting (lowlight, all languages by default). */
  codeBlock?: false | Partial<CodeBlockLowlightOptions>
  horizontalRule?: false | Partial<HorizontalRuleOptions>
  /** Text color. */
  color?: false | Partial<ColorOptions>
  /** Background (highlight) color. */
  highlight?: false | Partial<HighlightOptions>
  textAlign?: false | Partial<TextAlignOptions>
  subscript?: false | Partial<SubscriptExtensionOptions>
  superscript?: false | Partial<SuperscriptExtensionOptions>
  /** Emoji suggestions triggered with `:`. */
  emoji?: false | Partial<EmojiOptions>
  /** Tables (`TableKit`) and the table menu. */
  table?: false | Partial<TableKitOptions>
  /** Image upload block (configure uploads with `imgUploadUrl` & co). */
  image?: false
}

/** Every key optional, at any depth (functions are kept as they are). */
export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends (...args: never[]) => unknown ? T[K] : T[K] extends object ? DeepPartial<T[K]> : T[K]
}

type ColorLabels = {
  title: string
  default: string
  gray: string
  brown: string
  orange: string
  yellow: string
  green: string
  blue: string
  purple: string
  pink: string
  red: string
}

type SlashCommandLabel = { title: string; description: string }

/** Every user-facing text of the editor. English defaults: `defaultLabels`. */
export interface TiptopLabels {
  /** Shown in an empty editor (`builtInExtensions.placeholder.placeholder` wins when set). */
  placeholder: string
  /** Text selection bubble menu. */
  selection: {
    bold: string
    italic: string
    underline: string
    strike: string
    code: string
    link: string
    linkMenu: string
    color: string
    colorMenu: string
    moreTools: string
    moreOptions: string
    superscript: string
    subscript: string
    alignLeft: string
    alignCenter: string
    alignRight: string
    alignJustify: string
  }
  link: {
    placeholder: string
    set: string
    open: string
    remove: string
  }
  table: {
    menu: string
    addColumnBefore: string
    addColumnAfter: string
    deleteColumn: string
    addRowAbove: string
    addRowBelow: string
    deleteRow: string
    mergeCells: string
    splitCell: string
    toggleHeaderRow: string
    toggleHeaderColumn: string
    deleteTable: string
  }
  /** Color menus: names of the text colors and of the background (highlight) colors. */
  colors: {
    text: ColorLabels
    highlight: ColorLabels
  }
  /** Block menu opened from the drag handle. */
  dragHandle: {
    color: string
    colorList: string
    transformInto: string
    resetFormatting: string
    duplicate: string
    copyToClipboard: string
    delete: string
    deleteShortcut: string
  }
  slash: {
    menu: string
    noResults: string
    groups: { typography: string; format: string; insert: string }
    commands: {
      paragraph: SlashCommandLabel
      heading1: SlashCommandLabel
      heading2: SlashCommandLabel
      heading3: SlashCommandLabel
      bulletList: SlashCommandLabel
      orderedList: SlashCommandLabel
      taskList: SlashCommandLabel
      blockquote: SlashCommandLabel
      codeBlock: SlashCommandLabel
      horizontalRule: SlashCommandLabel
      imageUploader: SlashCommandLabel
      table: SlashCommandLabel
    }
  }
  emoji: {
    noResults: string
  }
  upload: {
    clickToUpload: string
    dragAndDrop: string
    maxFileSize: string
    unsupportedType: (type: string) => string
    tooLarge: (sizeMb: string, maxMb: number) => string
    failed: string
    cancelled: string
    networkError: string
    noUrl: string
  }
  /** Titles of the toast notifications. */
  toast: {
    error: string
    info: string
  }
  comments: {
    addComment: string
  }
}

export type ImageUploadResponseResolver =
  | string
  | string[]
  | ((response: Record<string, unknown>) => string | null | undefined)

export type TiptopEditorOptions = Omit<Partial<UseEditorOptions & {
  /**
 * The url of the server where the file should be uploaded.
 * If not specified, the imageUploader will "fake" an upload for
 * some seconds and create a local Url with the image file.
 * @default undefined
 */
  imgUploadUrl?: string
  /**
 * The key that holds the value of the image url from your server's response.
 * Supports nested paths like `data.url`, path arrays like `['data', 'url']`,
 * or a custom resolver function.
 * @default undefined
 */
  imgUploadResponseKey?: ImageUploadResponseResolver
  /**
 * Custom HTTP headers to include in the image upload request.
 * Useful for passing authorization tokens or other API headers.
 * @default undefined
 */
  imgUploadHeaders?: Record<string, string>
  /**
 * Disables the default Card wrapper and removes the editor's built-in padding.
 * Use this when you want to embed the editor inside your own layout container.
 * @default false
 */
  disableDefaultContainer?: boolean
  /**
 * Controls whether the drag handle is rendered.
 * @default true
 */
  showDragHandle?: boolean
  /**
 * Enables the comment system. When `true`:
 * - The `CommentMark` and `NodeCommentExtension` extensions are added automatically.
 * - A `CommentSelectionMenu` bubble menu is rendered that appears on text selection
 *   when the editor is in view mode (`editable: false`).
 * - Wrap the editor with `CommentsProvider` and add your own comment drawer using `useComments()` and `useCommentActions()`.
 * @default false
 */
  showCommentMenu?: boolean
  /** Same as `labels.comments.addComment`, which wins when both are set. @default "Add comment" */
  commentMenuLabel?: string
  /**
   * Translate or reword the editor's texts. Merged deeply over `defaultLabels` (English),
   * so only the strings you pass change. Explicit `slashCommands` customizations win.
   * @example { placeholder: 'Écrivez…', selection: { bold: 'Gras' } }
   */
  labels?: DeepPartial<TiptopLabels>
  /**
 * Additional Tiptap extensions to append after the built-in editor set.
 * Use this to add feature-specific extensions like AI commands or collaboration.
 * To replace a built-in extension, disable it in `builtInExtensions` first.
 * @default undefined
 */
  extraExtensions?: Extensions
  /**
   * Configure or disable the built-in extensions. Disabling one also removes its UI
   * (slash commands, menu buttons).
   * @example { table: false, starterKit: { heading: { levels: [1, 2] } } }
   */
  builtInExtensions?: TiptopBuiltInExtensions
  /**
   * Customize the slash (`/`) menu. Receives the built-in groups (already filtered
   * to the enabled extensions) and returns the groups to show: add, remove,
   * reorder or rename entries. Read on every `/`, so changes apply immediately.
   * @example (groups) => [...groups, { key: 'custom', title: 'Custom', commands: [myCommand] }]
   */
  slashCommands?: (defaultGroups: SlashCommandGroup[], editor: Editor) => SlashCommandGroup[]
}>, 'extensions'>

export interface EditorButtonProps {
  tooltipText?: React.ReactNode,
  isIconOnly?: boolean,
  isDisabled?: boolean,
  withActive?: boolean,
  buttonKey: string | object,
  text?: string,
  editor: Editor,
  iconClass?: string,
  icon?: keyof typeof icons,
  variant?: "primary" | "secondary" | "tertiary" | "outline" | "ghost" | "danger" | "danger-soft",
  onPressed?: () => void,
}

export interface SlashCommandGroupCommandsProps {
  /** Unique key. Built-in keys: `paragraph`, `heading1`-`heading3`, `bulletList`, `orderedList`, `taskList`, `blockquote`, `codeBlock`, `horizontalRule`, `imageUploader`, `table`. */
  key: string,
  title: string,
  icon: TiptopIcon,
  description?: string,
  /** Extra words matched by the `/` query, besides the title. */
  keywords?: string[],
  /** Runs the command. Delete `range` first to remove the typed `/query`. */
  command: ({ editor, range }: { editor: Editor, range: Range }) => void
}

export interface SlashCommandGroupProps {
  key: string,
  title: string,
  commands: SlashCommandGroupCommandsProps[]
}

/** One entry of the slash (`/`) menu. */
export type SlashCommandItem = SlashCommandGroupCommandsProps
/** A titled group of entries in the slash (`/`) menu. */
export type SlashCommandGroup = SlashCommandGroupProps

export type TiptopEditorProps = Omit<EditorContentProps, 'editor'> & {
  /**
 * The exact same options of the `useEditor` hook,
 * plus some other options specific to the Tiptop ccomponent
 * implementation.
 */
  editorOptions?: TiptopEditorOptions
  slots?: TiptopEditorSlots
}

export interface ColorButtonProps {
  editor: Editor;
  buttonType: string | 'text' | 'highlight';
  hsl: string;
  color: string;
  bgColor: string;
  tooltipText?: string;
  tooltipDisabled?: boolean;
}

export interface TextSelectionMenuProps {
  editor: Editor;
  prepend?: React.ReactNode;
  append?: React.ReactNode;
}

export interface TiptopEditorSlotProps {
  editor: Editor
}

export type TiptopEditorSlot =
  | React.ReactNode
  | ((props: TiptopEditorSlotProps) => React.ReactNode)

export interface TiptopEditorSlots {
  /** The slot before the actual editor content.*/
  editorTop?: TiptopEditorSlot
  /** The slot after the actual editor content.*/
  editorBottom?: TiptopEditorSlot
  /** The slot at the start of the selection Menu, right before the Bold button.*/
  selectionMenuPrepend?: TiptopEditorSlot
  /** The slot at the end of the selection Menu, right before the More options button.*/
  selectionMenuAppend?: TiptopEditorSlot
  /** The slot at the start of the table selection Menu.*/
  tableMenuPrepend?: TiptopEditorSlot
  /** The slot at the end of the table selection Menu.*/
  tableMenuAppend?: TiptopEditorSlot
  /** The slot after the first section in the Drag Handle Menu.
   * 
   * Must have a parent of type DropdownSection in order to be displayed.
  */
  dragHandleDropdown?: TiptopEditorSlot
}

export interface DocumentWord {
  /** 0-based index of this word within its block node */
  index: number
  /** Plain text of this word */
  text: string
  /** Absolute ProseMirror position of the word's first character */
  absFrom: number
  /** Absolute ProseMirror position after the word's last character */
  absTo: number
}

export interface DocumentNode {
  /** 0-based index of this block in the document */
  index: number
  /** ProseMirror node type name (e.g. "paragraph", "heading") */
  type: string
  /** Full plain-text content of this block */
  text: string
  /** Absolute ProseMirror position of the block's opening tag */
  absFrom: number
  /** Absolute ProseMirror position after the block's closing tag */
  absTo: number
  /** Words extracted from this block's text */
  words: DocumentWord[]
  /**
   * Maps each character index in `text` to its absolute ProseMirror position.
   * Use this when word-level precision is not enough.
   */
  charMap: number[]
}

export interface DocumentMap {
  nodes: DocumentNode[]
}

/**
 * Replacement content for a targeted update.
 * - `string`: plain text — marks from the replaced range are automatically preserved.
 * - `JSONContent[]`: rich inline content (text nodes with explicit marks, etc.).
 */
export type TargetedUpdateReplacement = string | JSONContent[]

export interface TargetedUpdate {
  /** 0-based index of the target block in the document */
  nodeIndex?: number
  /** 0-based word index within the target block */
  wordIndex?: number
  /** Inclusive `[startWordIndex, endWordIndex]` word range within the target block */
  wordRange?: [number, number]
  /**
   * 0-based character offset from the start of the block's text content.
   * Must be paired with `charTo`.
   */
  charFrom?: number
  /**
   * 0-based exclusive character offset from the start of the block's text content.
   * Must be paired with `charFrom`.
   */
  charTo?: number
  /** Content to replace the targeted range with */
  replacement: TargetedUpdateReplacement
}

export interface TiptopEditorHandle {
  getEditor: () => Editor | null
  on: Editor['on']
  off: Editor['off']
  once: Editor['once']
  /**
   * Returns a structured map of all top-level block nodes in the document with
   * their text content, word boundaries, and absolute ProseMirror positions.
   * Pass this to your AI model so it can reference specific locations.
   * Returns `null` if the editor is not yet mounted.
   */
  getDocumentMap: () => DocumentMap | null
  /**
   * Applies a single targeted content update, preserving marks on plain-text
   * replacements. Returns `true` on success.
   */
  applyTargetedUpdate: (update: TargetedUpdate) => boolean
  /**
   * Applies multiple targeted updates in one atomic ProseMirror transaction,
   * processing from the bottom of the document upward so earlier replacements
   * never shift the positions of later ones. Returns `true` on success.
   */
  applyTargetedUpdates: (updates: TargetedUpdate[]) => boolean
}

export interface KeyDownRef {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
}

// ─── Comments ────────────────────────────────────────────────────────────────

export interface TiptopCommentReply {
  id: string
  content: string
  author?: string
  createdAt: Date
}

export interface TiptopComment {
  id: string
  /** 'inline' — applied to a text range via a mark. 'node' — applied to a whole block node. */
  type: 'inline' | 'node'
  content: string
  author?: string
  createdAt: Date
  replies: TiptopCommentReply[]
  resolved: boolean
}

export type PendingComment =
  | { id: string; type: 'inline'; from: number; to: number }
  | { id: string; type: 'node'; nodePos: number }

export interface CommentsContextValue {
  comments: TiptopComment[]
  activeCommentId: string | null
  pendingComment: PendingComment | null
  addComment: (id: string, type: 'inline' | 'node', content: string, author?: string) => void
  removeComment: (id: string) => void
  resolveComment: (id: string) => void
  replyToComment: (commentId: string, content: string, author?: string) => void
  setActiveCommentId: (id: string | null) => void
  setPendingComment: (comment: PendingComment | null) => void
  getComment: (id: string) => TiptopComment | undefined
}

export interface ImageUploaderExtensionOptions {
  /**
   * The url of the server where the file should be uploaded.
   * If not specified, the imageUploader will "fake" an upload for
   * some seconds and create a local Url with the image file.
   * @default undefined
   */
  imgUploadUrl?: string
  /**
   * The key that holds the value of the image url from your server's response.
   * Supports nested paths like `data.url`, path arrays like `['data', 'url']`,
   * or a custom resolver function.
   * @default undefined
   */
  imgUploadResponseKey?: ImageUploadResponseResolver
  allowedMimeTypes?: string[]
  maxFileSize: number
  imgUploadHeaders?: Record<string, string>
  /** Returns the editor's current labels (upload errors and toasts). */
  getLabels: () => TiptopLabels
}

export interface ImageUploaderExtensionStorage {
  uploadImageFromFile: (editor: Editor, file: File, id: string, updateExisting?: boolean, pos?: number) => void
}
