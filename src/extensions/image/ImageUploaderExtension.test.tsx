import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Editor } from '@tiptap/react'
import TiptopEditor from '../../components/editor/TiptopEditor'
import type { TiptopEditorHandle, TiptopEditorOptions } from '../../types'

afterEach(cleanup)

const renderEditor = async (editorOptions: TiptopEditorOptions = {}) => {
  const ref: { current: TiptopEditorHandle | null } = { current: null }
  render(<TiptopEditor ref={ref} editorOptions={{ immediatelyRender: true, ...editorOptions }} />)
  await waitFor(() => expect(ref.current?.getEditor()).toBeTruthy())
  return ref.current!.getEditor()!
}

const uploaderOptions = (editor: Editor) =>
  editor.extensionManager.extensions.find((extension) => extension.name === 'imageUploaderExtension')!.options as { maxFileSize: number; allowedMimeTypes: string[] }

const fileHandler = (editor: Editor) =>
  editor.extensionManager.extensions.find((extension) => extension.name === 'fileHandler')!.options as {
    onPaste: (editor: Editor, files: File[]) => boolean
    onDrop: (editor: Editor, files: File[], pos: number) => boolean
  }

const uploaders = (editor: Editor) => {
  const found: Record<string, unknown>[] = []
  editor.state.doc.descendants((node) => {
    if (node.type.name === 'imageUploader') found.push(node.attrs)
  })
  return found
}

const png = (bytes = 10) => new File([new Uint8Array(bytes)], 'pixel.png', { type: 'image/png' })

describe('image upload limits', () => {
  it('keeps 5 MB and PNG/JPEG by default', async () => {
    const editor = await renderEditor()
    expect(uploaderOptions(editor).maxFileSize).toBe(5 * 1024 * 1024)
    expect(uploaderOptions(editor).allowedMimeTypes).toEqual(['image/jpeg', 'image/png', 'image/jpg'])
  })

  it('takes the size and types given in editorOptions', async () => {
    const editor = await renderEditor({ imgUploadMaxSize: 10 * 1024 * 1024, imgUploadMimeTypes: ['image/png', 'image/webp'] })
    expect(uploaderOptions(editor).maxFileSize).toBe(10 * 1024 * 1024)
    expect(uploaderOptions(editor).allowedMimeTypes).toEqual(['image/png', 'image/webp'])
  })
})

describe('pasting and dropping images', () => {
  it('a pasted image gets its own uploader block', async () => {
    const editor = await renderEditor()
    expect(fileHandler(editor).onPaste(editor, [png()])).toBe(true)
    expect(uploaders(editor)).toHaveLength(1)
    expect(uploaders(editor)[0]).toMatchObject({ name: 'pixel.png', uploading: true })
  })

  it('a dropped image lands at the drop position', async () => {
    const editor = await renderEditor({ content: '<p>First</p><p>Second</p>' })
    expect(fileHandler(editor).onDrop(editor, [png()], 1)).toBe(true)
    expect(editor.state.doc.firstChild?.type.name).toBe('imageUploader')
  })

  it('a file over the limit adds no block', async () => {
    const editor = await renderEditor({ imgUploadMaxSize: 5 })
    fileHandler(editor).onPaste(editor, [png(10)])
    expect(uploaders(editor)).toHaveLength(0)
  })
})
