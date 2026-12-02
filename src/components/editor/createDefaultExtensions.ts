import type { Editor, Extensions } from '@tiptap/core'
import { Placeholder } from '@tiptap/extensions'
import { ListKit } from '@tiptap/extension-list'
import { TableKit } from '@tiptap/extension-table'
import Highlight from '@tiptap/extension-highlight'
import StarterKit from '@tiptap/starter-kit'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import TextAlign from '@tiptap/extension-text-align'
import { TextStyle, Color } from '@tiptap/extension-text-style'
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import { lowlight } from '../../extensions/CodeBlock'
import TiptopEmoji from '../../extensions/emoji/TiptopEmoji'
import { ImageUploader } from '../../extensions/image/ImageUploader'
import ImageUploaderExtension from '../../extensions/image/ImageUploaderExtension'
import HorizontalRule from '../../extensions/HorizontalRule'
import SlashCommand from '../../extensions/slashCommand/SlashCommand'
import { createSlashCommandSuggestion } from '../../extensions/slashCommand/SlashCommandSuggestion'
import type { ImageUploadResponseResolver, SlashCommandGroup, TiptopBuiltInExtensions } from '../../types'

interface CreateDefaultExtensionsOptions {
  imgUploadUrl?: string
  imgUploadResponseKey?: ImageUploadResponseResolver
  imgUploadHeaders?: Record<string, string>
  imgUploadMaxSize?: number
  imgUploadMimeTypes?: string[]
  builtInExtensions?: TiptopBuiltInExtensions
  /** Returns the slash menu groups for an editor; called on every `/` query. */
  getSlashCommandGroups: (editor: Editor) => SlashCommandGroup[]
}

type KitOptions = Record<string, unknown>

/**
 * Merges "kit" options (StarterKit, TableKit…) one sub-extension at a time:
 * `false` disables it, an object is merged over the default object.
 */
const mergeKitOptions = (defaults: KitOptions, overrides: KitOptions = {}): KitOptions => {
  const merged: KitOptions = { ...defaults }
  for (const [key, value] of Object.entries(overrides)) {
    const base = defaults[key]
    merged[key] = value && typeof value === 'object' && base && typeof base === 'object'
      ? { ...base, ...value }
      : value
  }
  return merged
}

const STARTER_KIT_DEFAULTS: KitOptions = {
  heading: { levels: [1, 2, 3] },
  link: { openOnClick: false, defaultProtocol: 'https' },
  dropcursor: { width: 1.5, color: 'var(--accent)' },
}

// Provided by dedicated built-ins (ListKit, CodeBlock, HorizontalRule): always off in StarterKit
const STARTER_KIT_MANAGED: KitOptions = {
  bulletList: false,
  orderedList: false,
  listItem: false,
  listKeymap: false,
  codeBlock: false,
  horizontalRule: false,
}

export const createDefaultExtensions = ({
  imgUploadUrl,
  imgUploadResponseKey,
  imgUploadHeaders,
  imgUploadMaxSize,
  imgUploadMimeTypes,
  builtInExtensions: config = {},
  getSlashCommandGroups,
}: CreateDefaultExtensionsOptions): Extensions => {
  const extensions: Extensions = [
    StarterKit.configure({
      ...mergeKitOptions(STARTER_KIT_DEFAULTS, config.starterKit as KitOptions),
      ...STARTER_KIT_MANAGED,
    }),
  ]

  const add = <T extends object>(option: false | Partial<T> | undefined, create: (options: Partial<T>) => Extensions[number]) => {
    if (option !== false) extensions.push(create(option ?? {}))
  }

  add(config.lists, options => ListKit.configure(options))
  add(config.placeholder, options => Placeholder.configure({ placeholder: "Write something, or type '/' for commands.", ...options }))
  add(config.horizontalRule, options => HorizontalRule.configure(options))
  add(config.codeBlock, options => CodeBlockLowlight.configure({ lowlight, ...options }))
  // TextStyle carries the color mark; it stays registered even without the color feature
  extensions.push(TextStyle)
  add(config.color, options => Color.configure(options))
  add(config.highlight, options => Highlight.configure({ multicolor: true, ...options }))
  add(config.textAlign, options => TextAlign.configure({ types: ['paragraph', 'heading'], ...options }))
  add(config.subscript, options => Subscript.configure(options))
  add(config.superscript, options => Superscript.configure(options))
  add(config.emoji, options => TiptopEmoji.configure({ ...TiptopEmoji.options, ...options }))
  add(config.table, options => TableKit.configure(mergeKitOptions({ table: { resizable: true } }, options as KitOptions)))

  if (config.image !== false) {
    extensions.push(
      ImageUploader,
      ImageUploaderExtension.configure({
        imgUploadUrl,
        imgUploadResponseKey,
        imgUploadHeaders,
        // Left out when not given, so the extension's own defaults apply.
        ...(imgUploadMaxSize ? { maxFileSize: imgUploadMaxSize } : {}),
        ...(imgUploadMimeTypes?.length ? { allowedMimeTypes: imgUploadMimeTypes } : {}),
      }),
    )
  }

  extensions.push(SlashCommand.configure({ suggestion: createSlashCommandSuggestion(getSlashCommandGroups) }))

  return extensions
}
