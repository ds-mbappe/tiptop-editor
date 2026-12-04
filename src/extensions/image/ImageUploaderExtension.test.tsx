import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Editor } from '@tiptap/react'
import TiptopEditor from '../../components/editor/TiptopEditor'
import type { TiptopEditorHandle, TiptopEditorOptions } from '../../types'

const toastDanger = vi.hoisted(() => vi.fn())
vi.mock('@heroui/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@heroui/react')>()
  return { ...actual, toast: Object.assign(actual.toast, { danger: toastDanger }) }
})

afterEach(() => {
  cleanup()
  toastDanger.mockClear()
})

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
    allowedMimeTypes: string[]
  }

const uploaders = (editor: Editor) => {
  const found: Record<string, unknown>[] = []
  editor.state.doc.descendants((node) => {
    if (node.type.name === 'imageUploader') found.push(node.attrs)
  })
  return found
}

const png = (bytes = 10) => new File([new Uint8Array(bytes)], 'pixel.png', { type: 'image/png' })
const webp = () => new File([new Uint8Array(10)], 'pixel.webp', { type: 'image/webp' })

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

  it('a file over the limit adds no block and says why, with the same size as the hint', async () => {
    const editor = await renderEditor({ imgUploadMaxSize: 512 * 1024 })
    fileHandler(editor).onPaste(editor, [png(600 * 1024)])
    expect(uploaders(editor)).toHaveLength(0)
    expect(toastDanger).toHaveBeenCalledWith('Error', { description: 'File too large: 0.59MB. Maximum size is 0.5MB.' })
  })

  it('accepts a file exactly at the limit', async () => {
    const editor = await renderEditor({ imgUploadMaxSize: 10 })
    fileHandler(editor).onPaste(editor, [png(10)])
    expect(uploaders(editor)).toHaveLength(1)
  })

  it('reaches the uploader with an image type that is not allowed, which refuses it with a message', async () => {
    const editor = await renderEditor()
    // FileHandler would drop it silently if its own list held only the allowed types
    expect(fileHandler(editor).allowedMimeTypes).toContain('image/webp')
    fileHandler(editor).onPaste(editor, [webp()])
    expect(uploaders(editor)).toHaveLength(0)
    expect(toastDanger).toHaveBeenCalledWith('Error', { description: 'Unsupported file type: image/webp' })
  })

  it('leaves files that are not images to the browser', async () => {
    const editor = await renderEditor({ imgUploadMimeTypes: ['image/png', 'image/x-custom'] })
    expect(fileHandler(editor).allowedMimeTypes).not.toContain('application/pdf')
    expect(fileHandler(editor).allowedMimeTypes).toContain('image/x-custom')
  })
})
