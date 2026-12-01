import { StrictMode } from 'react'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import TiptopEditor from '../editor/TiptopEditor'
import type { TiptopComment, TiptopEditorHandle } from '../../types'
import { CommentsProvider } from './CommentsContext'
import { useCommentActions } from './useCommentActions'
import { useComments } from './useComments'

type Api = {
  actions: ReturnType<typeof useCommentActions>
  ctx: NonNullable<ReturnType<typeof useComments>>
}

/** A "sidebar" rendered next to the editor, outside of its React tree. */
const Drawer = ({ expose }: { expose: (api: Api) => void }) => {
  const actions = useCommentActions()
  const ctx = useComments()
  if (ctx) expose({ actions, ctx })
  return null
}

const setup = (onCommentsChange = vi.fn(), initialComments?: TiptopComment[]) => {
  const api: { current: Api | null } = { current: null }
  const editorRef: { current: TiptopEditorHandle | null } = { current: null }

  render(
    <StrictMode>
      <CommentsProvider onCommentsChange={onCommentsChange} initialComments={initialComments}>
        <TiptopEditor
          ref={editorRef}
          editorOptions={{ content: '<p>Hello world</p>', editable: false, showCommentMenu: true, immediatelyRender: true }}
        />
        <Drawer expose={(value) => { api.current = value }} />
      </CommentsProvider>
    </StrictMode>,
  )

  return { api, editorRef, onCommentsChange }
}

afterEach(cleanup)

describe('comments', () => {
  it('lets a drawer rendered outside the editor apply, resolve and remove comments', async () => {
    const { api, editorRef } = setup()
    await waitFor(() => expect(editorRef.current?.getEditor()).toBeTruthy())
    const editor = editorRef.current!.getEditor()!

    act(() => api.current!.actions.submit({ id: 'c1', type: 'inline', from: 1, to: 6 }, 'Nice word'))
    expect(editor.getHTML()).toContain('data-comment-id="c1"')
    expect(api.current!.ctx.comments).toMatchObject([{ id: 'c1', content: 'Nice word', resolved: false }])

    act(() => api.current!.actions.resolve('c1'))
    expect(editor.getHTML()).not.toContain('data-comment-id')
    expect(api.current!.ctx.comments[0].resolved).toBe(true)

    act(() => api.current!.actions.remove('c1'))
    expect(api.current!.ctx.comments).toHaveLength(0)
  })

  it('calls onCommentsChange exactly once per change, even in StrictMode', async () => {
    const { api, editorRef, onCommentsChange } = setup()
    await waitFor(() => expect(editorRef.current?.getEditor()).toBeTruthy())

    act(() => api.current!.actions.submit({ id: 'c1', type: 'inline', from: 1, to: 6 }, 'First'))
    act(() => api.current!.ctx.replyToComment('c1', 'A reply'))

    expect(onCommentsChange).toHaveBeenCalledTimes(2)
    expect(onCommentsChange.mock.lastCall![0][0].replies).toHaveLength(1)
  })

  it('does not call onCommentsChange for initialComments', async () => {
    const initial: TiptopComment[] = [
      { id: 'c0', type: 'inline', content: 'Loaded', createdAt: new Date(), replies: [], resolved: false },
    ]
    const { editorRef, onCommentsChange } = setup(vi.fn(), initial)
    await waitFor(() => expect(editorRef.current?.getEditor()).toBeTruthy())

    expect(onCommentsChange).not.toHaveBeenCalled()
  })
})
