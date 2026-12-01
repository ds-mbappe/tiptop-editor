import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import TiptopEditor from './TiptopEditor'
import type { TiptopEditorHandle } from '../../types'

afterEach(cleanup)

describe('TiptopEditor', () => {
  it('starts with an empty document when no content is given', async () => {
    const ref: { current: TiptopEditorHandle | null } = { current: null }
    const { container } = render(<TiptopEditor ref={ref} editorOptions={{ immediatelyRender: true }} />)

    await waitFor(() => expect(ref.current?.getEditor()).toBeTruthy())
    const editor = ref.current!.getEditor()!

    expect(editor.isEmpty).toBe(true)
    expect(container.querySelector('.is-editor-empty')?.getAttribute('data-placeholder'))
      .toBe("Write something, or type '/' for commands.")
  })

  it('renders the given content', async () => {
    const ref: { current: TiptopEditorHandle | null } = { current: null }
    render(<TiptopEditor ref={ref} editorOptions={{ content: '<p>Hello</p>', immediatelyRender: true }} />)

    await waitFor(() => expect(ref.current?.getEditor()).toBeTruthy())
    expect(ref.current!.getEditor()!.getHTML()).toBe('<p>Hello</p>')
  })

  it('has a readable name in React DevTools', () => {
    expect(TiptopEditor.displayName).toBe('TiptopEditor')
  })
})
