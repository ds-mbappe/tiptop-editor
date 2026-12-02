import { createContext, useContext } from 'react'
import type { DeepPartial, TiptopLabels } from './types'

const colorNames = (suffix: string) => ({
  gray: `Gray ${suffix}`,
  brown: `Brown ${suffix}`,
  orange: `Orange ${suffix}`,
  yellow: `Yellow ${suffix}`,
  green: `Green ${suffix}`,
  blue: `Blue ${suffix}`,
  purple: `Purple ${suffix}`,
  pink: `Pink ${suffix}`,
  red: `Red ${suffix}`,
})

/** The editor's English texts, used for every label not passed in `editorOptions.labels`. */
export const defaultLabels: TiptopLabels = {
  placeholder: "Write something, or type '/' for commands.",
  selection: {
    bold: 'Bold',
    italic: 'Italic',
    underline: 'Underline',
    strike: 'Strikethrough',
    code: 'Code',
    link: 'Link',
    linkMenu: 'Link menu',
    color: 'Color/Background',
    colorMenu: 'Color menu',
    moreTools: 'More tools',
    moreOptions: 'More options',
    superscript: 'Superscript',
    subscript: 'Subscript',
    alignLeft: 'Align left',
    alignCenter: 'Align center',
    alignRight: 'Align right',
    alignJustify: 'Align justify',
  },
  link: {
    placeholder: 'Enter a link...',
    set: 'Set link',
    open: 'Open link',
    remove: 'Remove link',
  },
  table: {
    menu: 'Table controls',
    addColumnBefore: 'Col before',
    addColumnAfter: 'Col after',
    deleteColumn: 'Delete col',
    addRowAbove: 'Row above',
    addRowBelow: 'Row below',
    deleteRow: 'Delete row',
    mergeCells: 'Merge',
    splitCell: 'Split',
    toggleHeaderRow: 'Header row',
    toggleHeaderColumn: 'Header col',
    deleteTable: 'Delete table',
  },
  colors: {
    text: { title: 'Text color', default: 'Default text', ...colorNames('text') },
    highlight: { title: 'Highlight color', default: 'Default background', ...colorNames('background') },
  },
  dragHandle: {
    color: 'Color',
    colorList: 'Color list',
    transformInto: 'Transform into',
    resetFormatting: 'Reset formatting',
    duplicate: 'Duplicate block',
    copyToClipboard: 'Copy to clipboard',
    delete: 'Delete',
    deleteShortcut: 'Del',
  },
  slash: {
    menu: 'Command menu',
    noResults: 'No results',
    groups: { typography: 'Typography', format: 'Format', insert: 'Insert' },
    commands: {
      paragraph: { title: 'Paragraph', description: '' },
      heading1: { title: 'Heading 1', description: '' },
      heading2: { title: 'Heading 2', description: '' },
      heading3: { title: 'Heading 3', description: '' },
      bulletList: { title: 'Bulleted list', description: '' },
      orderedList: { title: 'Ordered list', description: '' },
      taskList: { title: 'Todo list', description: '' },
      blockquote: { title: 'Blockquote', description: '' },
      codeBlock: { title: 'Code block', description: '' },
      horizontalRule: { title: 'Separator', description: '' },
      imageUploader: { title: 'Image', description: '' },
      table: { title: 'Table', description: '' },
    },
  },
  emoji: {
    noResults: 'No results',
  },
  upload: {
    clickToUpload: 'Click to upload',
    dragAndDrop: 'or drag and drop',
    maxFileSize: 'Maximum file size 5MB.',
    unsupportedType: (type) => `Unsupported file type: ${type}`,
    tooLarge: (sizeMb, maxMb) => `File too large: ${sizeMb}MB. Maximum size is ${maxMb}MB.`,
    failed: 'Upload failed',
    cancelled: 'Upload cancelled',
    networkError: 'Network error during upload',
    noUrl: 'No URL returned from server',
  },
  toast: {
    error: 'Error',
    info: 'Info',
  },
  comments: {
    addComment: 'Add comment',
  },
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const deepMerge = (base: Record<string, unknown>, override: Record<string, unknown>): Record<string, unknown> => {
  const merged: Record<string, unknown> = { ...base }
  for (const [key, value] of Object.entries(override)) {
    if (value === undefined) continue
    merged[key] = isPlainObject(value) && isPlainObject(base[key]) ? deepMerge(base[key], value) : value
  }
  return merged
}

/** Merges partial labels over the defaults, later ones winning. */
export const mergeLabels = (...overrides: (DeepPartial<TiptopLabels> | undefined)[]): TiptopLabels =>
  overrides.reduce<Record<string, unknown>>(
    (merged, override) => (override ? deepMerge(merged, override as Record<string, unknown>) : merged),
    defaultLabels as unknown as Record<string, unknown>,
  ) as unknown as TiptopLabels

export const TiptopLabelsContext = createContext<TiptopLabels>(defaultLabels)

/** The labels of the surrounding `TiptopEditor` (the English defaults outside of one). */
export const useTiptopLabels = () => useContext(TiptopLabelsContext)

