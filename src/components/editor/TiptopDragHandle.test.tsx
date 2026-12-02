import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import TiptopEditor from './TiptopEditor'
import type { TiptopEditorHandle, TiptopEditorOptions } from '../../types'

afterEach(cleanup)

describe('TiptopDragHandle', () => {
  it('keeps its plugin registered when the editor re-renders, so suggestion menus stay open', async () => {
    const ref: { current: TiptopEditorHandle | null } = { current: null }
    const options: TiptopEditorOptions = { content: '<p>Hello</p>', immediatelyRender: true }
    const { rerender } = render(<TiptopEditor ref={ref} editorOptions={options} />)
    await waitFor(() => expect(ref.current?.getEditor()).toBeTruthy())
    const editor = ref.current!.getEditor()!
    const isDragHandle = (key: string) => key.startsWith('dragHandle')
    await waitFor(() => expect(editor.state.plugins.some((plugin) => isDragHandle((plugin as unknown as { key: string }).key))).toBe(true))

    // Re-registering a plugin reconfigures the state, which destroys and recreates every plugin view,
    // the `/` and `:` suggestion views included: an open menu closes. A parent re-render must not do that.
    const pluginsBefore = editor.state.plugins
    rerender(<TiptopEditor ref={ref} editorOptions={options} />)
    rerender(<TiptopEditor ref={ref} editorOptions={options} />)

    expect(editor.state.plugins).toBe(pluginsBefore)
  })
})
