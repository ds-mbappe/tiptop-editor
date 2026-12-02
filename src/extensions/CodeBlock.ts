import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'

import { all, createLowlight } from 'lowlight'

/** Shared lowlight instance (all languages) used by the built-in code block. */
export const lowlight = createLowlight(all)

export const CodeBlock = CodeBlockLowlight.configure({
  lowlight
});
