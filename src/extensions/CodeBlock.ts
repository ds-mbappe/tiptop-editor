import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'

import { common, createLowlight } from 'lowlight'

/**
 * Shared lowlight instance used by the built-in code block: lowlight's `common` set (about 35 languages).
 * Pass your own (e.g. `createLowlight(all)`) with `builtInExtensions.codeBlock.lowlight` for more.
 */
export const lowlight = createLowlight(common)

export const CodeBlock = CodeBlockLowlight.configure({
  lowlight
});
