import { createContext } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { Editor } from '@tiptap/react'
import type { CommentsContextValue } from '../../types'

export const CommentsContext = createContext<CommentsContextValue | null>(null)

/**
 * Internal (not exported from the package): a `TiptopEditor` rendered inside a
 * `CommentsProvider` registers its editor here, so comment hooks used outside
 * the editor's own tree (e.g. a sidebar drawer) can still reach it.
 */
export const CommentsEditorBridgeContext = createContext<{
  editor: Editor | null
  setEditor: Dispatch<SetStateAction<Editor | null>>
} | null>(null)
